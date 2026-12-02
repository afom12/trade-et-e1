"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Camera,
  CreditCard,
  FileCheck2,
  FileText,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  Upload,
  WalletCards,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { compressImage } from "@/lib/image-compressor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  companyIdentitySchema,
  companyLocationContactSchema,
  companyOnboardingInputSchema,
  companyVerificationPreferencesSchema,
  type CompanyOnboardingInput,
} from "@/lib/validation/company-onboarding";
import {
  onboardingBusinessTrack,
  resolveSellerOnboardingMode,
  type SellerMarketId,
} from "@/lib/seller-onboarding-mode";
import { SELLER_MARKET_STREAMS, resolveSellerModeDashboard } from "@/lib/seller-market-streams";
import { SELLER_COUNTRIES } from "@/lib/seller-country-markets";
import { clearSavedPackageCart, formatPackagePrice, SELLER_PACKAGE_CART_KEY } from "@/lib/seller-package-cart";
import { readTrialMarkets, trialCardSummary, trialRuleForStream } from "@/lib/seller-onboarding-trial";
import { useTrialSettings } from "@/lib/use-trial-settings";
import {
  CHECKOUT_SESSION_PARAM,
  CHAPA_TRANSACTION_PARAM,
  ARIFPAY_NONCE_PARAM,
  clearSellerJourneyState,
  isCheckoutSessionId,
  readPaidCheckoutSession,
  savePaidCheckoutSession,
  readPaidChapaTransaction,
  readSellerPaymentCountry,
  savePaidChapaTransaction,
  readPaidArifpayNonce,
  savePaidArifpayNonce,
} from "@/lib/seller-onboarding-journey";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";
import { SellerJourneyProgress } from "./seller-journey-progress";

type FormState = CompanyOnboardingInput;
type StepKey = "identity" | "location" | "verification";
type DocumentType = "TRADE_LICENSE" | "TIN_CERTIFICATE" | "OTHER";

type PaidReceipt = {
  sessionId: string;
  provider: "STRIPE" | "CHAPA" | "ARIFPAY";
  amountTotal: number;
  currency: string;
  packages: { id: string; name: string }[];
};

type PaymentState =
  | { status: "none" }
  | { status: "verifying"; sessionId: string; provider: "STRIPE" | "CHAPA" | "ARIFPAY" }
  | { status: "paid"; receipt: PaidReceipt }
  | { status: "error"; sessionId: string; provider: "STRIPE" | "CHAPA" | "ARIFPAY"; message: string };

/** Same sections as the main-branch seller onboarding form. */
const steps: { key: StepKey; title: string; description: string; icon: ReactNode }[] = [
  {
    key: "identity",
    title: "Company Identity",
    description: "Your registered business name and legal details.",
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    key: "location",
    title: "Location & Contact",
    description: "Where buyers can find and reach your business.",
    icon: <MapPin className="h-4 w-4" />,
  },
  {
    key: "verification",
    title: "Verification",
    description: "Add documents to get your business verified.",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

const inputClass =
  "h-11 rounded-xl border-[#e5e7eb] bg-[#f9fafb] transition-all sm:h-10 duration-200 focus:border-[#16a34a] focus:bg-white focus:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 dark:focus:border-green-500 dark:focus:bg-white/10";

function readCartPlanIds(): string[] {
  try {
    const cart = JSON.parse(localStorage.getItem(SELLER_PACKAGE_CART_KEY) ?? "[]");
    return Array.isArray(cart)
      ? cart.map((item: { planId?: unknown }) => item.planId).filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

/** A selection of free packages only needs no payment before business details. */
function isFreeOnlyCart(items: Array<{ price?: number }>) {
  return items.length > 0 && items.every((item) => !item.price);
}

function readCartItems(): Array<{ name?: string; price?: number; currency?: string }> {
  try {
    const cart = JSON.parse(localStorage.getItem(SELLER_PACKAGE_CART_KEY) ?? "[]");
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

export function CompanyOnboardingForm({
  selectedMarkets,
  checkoutSessionId,
  chapaTransactionReference,
  arifpayNonce,
}: {
  selectedMarkets: SellerMarketId[];
  /** Stripe Checkout session id returned from the payment step. */
  checkoutSessionId?: string;
  /** Chapa transaction reference returned from hosted checkout. */
  chapaTransactionReference?: string;
  /** ArifPay nonce returned from hosted checkout. */
  arifpayNonce?: string;
}) {
  const router = useRouter();

  // Read persisted markets from package selection / role selector if available
  const [effectiveMarkets, setEffectiveMarkets] = useState<SellerMarketId[]>(() => {
    let initialMarkets = selectedMarkets;
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("trade_et_seller_selected_markets");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            initialMarkets = parsed as SellerMarketId[];
          }
        }
      }
    } catch {
      // storage unavailable
    }
    return initialMarkets;
  });

  const mode = useMemo(() => resolveSellerOnboardingMode(effectiveMarkets), [effectiveMarkets]);
  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<FormState>(() => {
    let initialCountry = "ET";
    let initialMarkets = selectedMarkets;
    try {
      if (typeof window !== "undefined") {
        const storedCountry = localStorage.getItem("trade_et_seller_country");
        if (storedCountry && storedCountry.trim()) initialCountry = storedCountry.trim().toUpperCase();
        const storedMarkets = localStorage.getItem("trade_et_seller_selected_markets");
        if (storedMarkets) {
          const parsed = JSON.parse(storedMarkets);
          if (Array.isArray(parsed) && parsed.length > 0) {
            initialMarkets = parsed as SellerMarketId[];
          }
        }
      }
    } catch {
      // storage unavailable
    }
    return {
      businessTrack: onboardingBusinessTrack(resolveSellerOnboardingMode(initialMarkets)),
      onboardingMode: resolveSellerOnboardingMode(initialMarkets),
      selectedMarkets: initialMarkets,
      legalName: "",
      displayName: "",
      registrationNo: "",
      tinNumber: "",
      countryCode: initialCountry,
      region: "",
      city: "",
      addressLine1: "",
      addressLine2: "",
      phone: "",
      email: "",
      website: "",
      submitForVerification: true,
      applyTrustBadge: false,
    };
  });
  const [documents, setDocuments] = useState<{
    businessLicense: File | null;
    tinCertificate: File | null;
    supportingDocuments: Array<File | null>;
  }>({ businessLicense: null, tinCertificate: null, supportingDocuments: [null] });
  // Set once the company exists, so a retry after a document failure never
  // creates a second company or claims the payment twice.
  const [draftCompanyId, setDraftCompanyId] = useState<string | null>(null);
  const storedDocumentKeys = useRef(new Set<string>());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [checkingExisting, setCheckingExisting] = useState(true);
  const [payment, setPayment] = useState<PaymentState>({ status: "none" });
  const [verifyAttempt, setVerifyAttempt] = useState(0);
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const primaryMarket = effectiveMarkets[0];
  const dashboardUrl = resolveSellerModeDashboard(primaryMarket);
  const activeStep = steps[stepIndex];
  const progress = ((stepIndex + 1) / steps.length) * 100;
  const cartItems = useMemo(() => (typeof window !== "undefined" ? readCartItems() : []), []);
  // The free trial needs no payment; any paid package in the cart still does.
  const trialChosen = useMemo(() => (typeof window !== "undefined" ? readTrialMarkets().length > 0 : false), []);

  useEffect(() => {
    if (selectedMarkets.length > 0 && effectiveMarkets.length === 0) {
      setEffectiveMarkets(selectedMarkets);
    }
  }, [selectedMarkets, effectiveMarkets.length]);

  useEffect(() => {
    const paymentCountry = readSellerPaymentCountry();
    if (paymentCountry) {
      setForm(current => ({ ...current, countryCode: paymentCountry }));
    }
  }, []);

  // The paid session comes back on the URL from Stripe; it is also kept in
  // storage so a refresh or re-visit can still claim it.
  useEffect(() => {
    const fromUrl = isCheckoutSessionId(checkoutSessionId) ? checkoutSessionId : null;
    if (fromUrl) {
      savePaidCheckoutSession(fromUrl);
      const url = new URL(window.location.href);
      url.searchParams.delete(CHECKOUT_SESSION_PARAM);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
    const chapaFromUrl = typeof chapaTransactionReference === "string" ? chapaTransactionReference : null;
    if (chapaFromUrl) {
      savePaidChapaTransaction(chapaFromUrl);
      const url = new URL(window.location.href);
      url.searchParams.delete(CHAPA_TRANSACTION_PARAM);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
    const chapaReference = chapaFromUrl ?? readPaidChapaTransaction();
    const arifpayFromUrl = typeof arifpayNonce === "string" ? arifpayNonce : null;
    if (arifpayFromUrl) {
      savePaidArifpayNonce(arifpayFromUrl);
      const url = new URL(window.location.href);
      url.searchParams.delete(ARIFPAY_NONCE_PARAM);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
    const arifpayReference = arifpayFromUrl ?? readPaidArifpayNonce();
    const sessionId = fromUrl ?? readPaidCheckoutSession();
    if (arifpayReference) setPayment({ status: "verifying", sessionId: arifpayReference, provider: "ARIFPAY" });
    else if (chapaReference) setPayment({ status: "verifying", sessionId: chapaReference, provider: "CHAPA" });
    else if (sessionId) setPayment({ status: "verifying", sessionId, provider: "STRIPE" });
  }, [checkoutSessionId, chapaTransactionReference, arifpayNonce]);

  const verifyingSessionId = payment.status === "verifying" ? payment.sessionId : null;
  const verifyingProvider = payment.status === "verifying" ? payment.provider : null;
  useEffect(() => {
    if (!verifyingSessionId || sessionPending || !session?.user) return;
    const controller = new AbortController();
    const verificationUrl = verifyingProvider === "CHAPA"
      ? `/api/seller-onboarding/chapa?tx_ref=${encodeURIComponent(verifyingSessionId)}`
      : verifyingProvider === "ARIFPAY"
        ? `/api/seller-onboarding/arifpay?nonce=${encodeURIComponent(verifyingSessionId)}`
        : `/api/seller-onboarding/checkout?session_id=${encodeURIComponent(verifyingSessionId)}`;
    fetch(verificationUrl, { signal: controller.signal })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "We couldn't confirm your payment.");
        if (data.claimed) {
          // Already used for a workspace; nothing left to claim here.
          clearSellerJourneyState();
          return setPayment({ status: "none" });
        }
        setPayment({ status: "paid", receipt: {
          ...(data as PaidReceipt),
          sessionId: data.sessionId ?? data.transactionReference,
          provider: verifyingProvider || "STRIPE",
        } });
      })
      .catch(cause => {
        if (controller.signal.aborted) return;
        setPayment({
          status: "error",
          sessionId: verifyingSessionId,
          provider: verifyingProvider || "STRIPE",
          message: cause instanceof Error ? cause.message : "We couldn't confirm your payment.",
        });
      });
    return () => controller.abort();
  }, [verifyingSessionId, verifyingProvider, verifyAttempt, session, sessionPending]);

  useEffect(() => {
    setForm(current => ({
      ...current,
      businessTrack: onboardingBusinessTrack(mode),
      onboardingMode: mode,
      selectedMarkets: effectiveMarkets,
    }));
  }, [mode, effectiveMarkets]);

  useEffect(() => {
    if (sessionPending) return;
    if (!session?.user) return setCheckingExisting(false);
    // A seller who already has a company (e.g. signing in from the Sell
    // journey) goes straight to the dashboard for the chosen sell mode, not
    // back to package selection.
    fetch("/api/user/seller-status")
      .then(response => response.json())
      .then(data => {
        if (!data.hasCompany) {
          const resumePath = typeof data.onboardingResumePath === "string" ? data.onboardingResumePath : null;
          const reference = resumePath ? new URL(resumePath, window.location.origin).searchParams.get(CHAPA_TRANSACTION_PARAM) : null;
          if (reference) {
            savePaidChapaTransaction(reference);
            setPayment(current => current.status === "none" ? { status: "verifying", sessionId: reference, provider: "CHAPA" } : current);
          }
          return setCheckingExisting(false);
        }
        clearSavedPackageCart();
        clearSellerJourneyState();
        router.replace(dashboardUrl);
      })
      .catch(() => setCheckingExisting(false));
  }, [dashboardUrl, router, session, sessionPending]);

  // Phones: a new step or an error can start off-screen, so bring it into view.
  const formTopRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(stepIndex);
  useEffect(() => {
    if (shownStep.current === stepIndex) return;
    shownStep.current = stepIndex;
    const top = formTopRef.current;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [stepIndex]);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [error]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm(current => ({ ...current, [key]: value }));
  };

  // A newly chosen document answers any "add your …" error, so clear it.
  const updateDocuments = (update: (current: typeof documents) => typeof documents) => {
    setError(null);
    setDocuments(update);
  };


  const validateStep = (key: StepKey) => {
    setError(null);
    if (key === "identity") {
      const result = companyIdentitySchema.safeParse(form);
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? "Please complete all required company identity fields.");
        return false;
      }
      return true;
    }
    if (key === "location") {
      const result = companyLocationContactSchema.safeParse(form);
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? "Please complete all location and contact fields.");
        return false;
      }
      // Required in this form, as in the main-branch form.
      if (!form.region?.trim()) {
        setError("Region is required.");
        return false;
      }
      if (!form.addressLine1?.trim()) {
        setError("Address line 1 is required.");
        return false;
      }
      return true;
    }
    const result = companyVerificationPreferencesSchema.safeParse(form);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Please review verification preferences.");
      return false;
    }
    if (form.submitForVerification) {
      if (!documents.businessLicense) {
        setError("Add your business license, or turn off verification to add it later.");
        return false;
      }
      if (!documents.tinCertificate) {
        setError("Add your TIN certificate, or turn off verification to add it later.");
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(activeStep.key)) return;
    setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const goBack = () => {
    setError(null);
    setStepIndex((prev) => Math.max(prev - 1, 0));
  };

  const storeDocument = async (companyId: string, file: File, type: DocumentType) => {
    const documentKey = `${type}:${file.name}:${file.size}:${file.lastModified}`;
    if (storedDocumentKeys.current.has(documentKey)) return;

    const fileToUpload = file.type.startsWith("image/") ? await compressImage(file) : file;
    const uploadBody = new FormData();
    uploadBody.append("file", fileToUpload);
    uploadBody.append("purpose", "document");
    const uploadResponse = await fetch("/api/upload", { method: "POST", body: uploadBody });
    const uploadPayload = (await uploadResponse.json().catch(() => null)) as { error?: string; url?: string } | null;
    if (!uploadResponse.ok || !uploadPayload?.url) {
      throw new Error(uploadPayload?.error ?? `Unable to upload ${file.name}.`);
    }

    const documentResponse = await fetch("/api/company/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyId,
        type,
        fileUrl: uploadPayload.url,
        originalFileName: file.name,
        mimeType: file.type,
      }),
    });
    const documentPayload = (await documentResponse.json().catch(() => null)) as { error?: string } | null;
    if (!documentResponse.ok) {
      throw new Error(documentPayload?.error ?? `Unable to record ${file.name}.`);
    }
    storedDocumentKeys.current.add(documentKey);
  };

  const openDashboard = () => {
    clearSavedPackageCart();
    clearSellerJourneyState();
    router.replace(dashboardUrl);
  };

  const handleSubmit = async () => {
    if (!validateStep(activeStep.key)) return;
    if (payment.status === "verifying") {
      setError("Please wait while we confirm your payment.");
      return;
    }
    const parsed = companyOnboardingInputSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the required business details.");
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);
    let companyId = draftCompanyId;

    try {
      if (!companyId) {
        // Creates the company and settles the package cart in one request:
        // paid card packages become active, local/free ones await approval.
        const response = await fetch("/api/onboarding/company", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...parsed.data,
            checkoutSessionId: payment.status === "paid" && payment.receipt.provider === "STRIPE" ? payment.receipt.sessionId : undefined,
            chapaTransactionReference: payment.status === "paid" && payment.receipt.provider === "CHAPA" ? payment.receipt.sessionId : undefined,
            arifpayNonce: payment.status === "paid" && payment.receipt.provider === "ARIFPAY" ? payment.receipt.sessionId : undefined,
            cartPlanIds: readCartPlanIds(),
            freeTrial: readTrialMarkets().length > 0,
            trialMarkets: readTrialMarkets(),
          }),
        });
        const payload = (await response.json().catch(() => ({}))) as { error?: string; companyId?: string };
        if (!response.ok) {
          setError(payload.error ?? "Unable to create company profile.");
          setLoading(false);
          return;
        }
        if (!payload.companyId) throw new Error("Company was created without a workspace identifier.");
        companyId = payload.companyId;
        setDraftCompanyId(companyId);
        // The package cart is settled; never submit it again.
        clearSavedPackageCart();
        clearSellerJourneyState();
      }

      const files: Array<{ file: File; type: DocumentType }> = [];
      if (documents.businessLicense) files.push({ file: documents.businessLicense, type: "TRADE_LICENSE" });
      if (documents.tinCertificate) files.push({ file: documents.tinCertificate, type: "TIN_CERTIFICATE" });
      for (const file of documents.supportingDocuments) {
        if (file) files.push({ file, type: "OTHER" });
      }
      for (const item of files) {
        await storeDocument(companyId, item.file, item.type);
      }

      if (form.submitForVerification) {
        const submitResponse = await fetch("/api/company/documents", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ companyId, action: "submit" }),
        });
        const submitPayload = (await submitResponse.json().catch(() => null)) as { error?: string } | null;
        if (!submitResponse.ok) {
          throw new Error(submitPayload?.error ?? "Your company was saved as a draft, but verification could not be submitted.");
        }
      }

      setSuccess(
        form.submitForVerification
          ? "Submitted for verification. Opening your dashboard…"
          : "Company saved. Opening your dashboard…",
      );
      openDashboard();
      return;
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? `${companyId ? "Your company is saved. " : ""}${err.message}`
          : "Unexpected error creating company profile.",
      );
    }
    setLoading(false);
  };

  if (sessionPending || checkingExisting) {
    return (
      <div className="flex flex-col items-center justify-center space-y-3 rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm dark:border-slate-800 dark:bg-[#10141f]">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Verifying seller status...</p>
      </div>
    );
  }

  // Business details and documents come only after the packages are paid
  // (or a free package was chosen). Without that, send the seller to pay first.
  const trialOnly = trialChosen && cartItems.every((item) => !item.price);
  if (payment.status === "error" || (payment.status === "none" && !isFreeOnlyCart(cartItems) && !trialOnly)) {
    return (
      <PaymentRequired
        payment={payment}
        hasPaidCart={cartItems.some((item) => Boolean(item.price))}
        onRetry={() => {
          if (payment.status === "error") setPayment({ status: "verifying", sessionId: payment.sessionId, provider: payment.provider });
          setVerifyAttempt((value) => value + 1);
        }}
      />
    );
  }

  const modeTitle = mode === "local" ? "Local seller setup" : mode === "global" ? "Global seller setup" : "Local + Global seller setup";
  const selectedLabels = effectiveMarkets.map((id) => SELLER_MARKET_STREAMS.find((market) => market.id === id)?.title ?? id);
  const documentRequirement = form.submitForVerification ? "Required" : "Optional";
  const supportingDocuments = documents.supportingDocuments;
  const canAddSupportingDocument = supportingDocuments.length < 3 && supportingDocuments.every(Boolean);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <SellerJourneyProgress current="Business details" skipPayment={payment.status === "none"} />
      <div
        id="onboarding-form"
        className="relative w-full overflow-clip rounded-2xl border border-[#e5e7eb]/80 bg-white shadow-sm dark:border-white/10 dark:bg-[#10141f]/95 sm:rounded-3xl sm:shadow-xl"
      >
        {/* Form Header */}
        <div className="border-b border-[#e5e7eb] bg-gradient-to-r from-[#f8fafb] to-white px-4 py-4 dark:border-white/10 dark:from-[#10141f] dark:to-[#151a27] sm:px-8 sm:py-6">
          <p className="hidden text-xs font-bold uppercase tracking-[0.2em] text-[#16a34a] sm:block">Seller Onboarding</p>
          <h1 className="text-lg font-bold text-[#111827] dark:text-white sm:mt-2 sm:text-2xl">{modeTitle}</h1>
          <p className="mt-1 hidden text-sm text-[#6b7280] dark:text-slate-400 sm:block">{activeStep.description}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5 sm:mt-3 sm:gap-2" aria-label="Selected marketplaces">
            {selectedLabels.map((label) => (
              <span
                key={label}
                className="inline-flex items-center rounded-full bg-[#16a34a]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#15803d] dark:bg-green-500/15 dark:text-green-300 sm:px-3 sm:py-1 sm:text-xs"
              >
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden />
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="px-4 pt-4 sm:px-8 sm:py-6">
          {/* Phones show the package/trial summary on the first step only; payment problems always show. */}
          <div className={stepIndex > 0 && payment.status !== "verifying" ? "max-sm:hidden" : undefined}>
            <PaymentNotice
              payment={payment}
              onRetry={() => setVerifyAttempt((value) => value + 1)}
            />
          </div>

          {/* Step Indicator */}
          <div ref={formTopRef} className="mb-5 mt-4 scroll-mt-24 sm:mb-8 sm:mt-2">
            {/* Tappable stepper (tablet and up); phones use the compact header below. */}
            <div className="hidden items-center justify-between sm:flex">
              {steps.map((step, index) => (
                <div key={step.key} className="flex flex-1 items-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (index < stepIndex) setStepIndex(index);
                    }}
                    aria-current={stepIndex === index ? "step" : undefined}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-300 sm:px-4 sm:text-sm ${
                      stepIndex === index
                        ? "bg-[#16a34a]/10 text-[#16a34a] ring-1 ring-[#16a34a]/20 dark:bg-green-500/15 dark:text-green-400 dark:ring-green-500/30"
                        : index < stepIndex
                          ? "cursor-pointer text-[#16a34a] hover:bg-[#16a34a]/5 dark:text-green-400"
                          : "text-[#9ca3af] dark:text-slate-500"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                        stepIndex === index
                          ? "bg-[#16a34a] text-white shadow-md shadow-green-500/25"
                          : index < stepIndex
                            ? "bg-[#16a34a] text-white"
                            : "bg-[#e5e7eb] text-[#9ca3af] dark:bg-white/10 dark:text-slate-500"
                      }`}
                    >
                      {index < stepIndex ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                    </span>
                    <span className="hidden sm:inline">{step.title}</span>
                  </button>
                  {index < steps.length - 1 && (
                    <div
                      className={`mx-1 h-0.5 flex-1 rounded-full transition-colors duration-300 sm:mx-2 ${
                        index < stepIndex ? "bg-[#16a34a]" : "bg-[#e5e7eb] dark:bg-white/10"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-end justify-between gap-3 sm:mt-5" aria-live="polite">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#16a34a] dark:text-green-400 sm:text-xs sm:font-medium sm:normal-case sm:tracking-normal sm:text-[#9ca3af] sm:dark:text-slate-500">
                  Step {stepIndex + 1} of {steps.length}
                </span>
                <h3 className="mt-0.5 flex items-center gap-2 text-base font-bold text-[#111827] dark:text-white sm:hidden">
                  {activeStep.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#6b7280] dark:text-slate-400 sm:hidden">{activeStep.description}</p>
              </div>
              <span className="hidden text-xs font-medium text-[#9ca3af] dark:text-slate-500 sm:inline">{Math.round(progress)}% complete</span>
            </div>
            {/* Phones: one segment per step. */}
            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:hidden" aria-hidden>
              {steps.map((step, index) => (
                <span
                  key={step.key}
                  className={`h-1.5 rounded-full transition-colors duration-300 ${index <= stepIndex ? "bg-[#16a34a]" : "bg-[#e5e7eb] dark:bg-white/10"}`}
                />
              ))}
            </div>
            <div className="mt-1.5 hidden h-1.5 overflow-hidden rounded-full bg-[#f0f0f0] dark:bg-white/5 sm:block">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#16a34a] to-[#22c55e] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Step Content */}
          {activeStep.key === "identity" ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
              <Field label="Legal Name *" id="legalName">
                <Input id="legalName" autoComplete="organization" placeholder="e.g. Acme Trading PLC" value={form.legalName} onChange={(e) => setField("legalName", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Display Name *" id="displayName">
                <Input id="displayName" placeholder="e.g. Acme Trading" value={form.displayName} onChange={(e) => setField("displayName", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Registration Number" id="registrationNo">
                <Input id="registrationNo" autoCapitalize="characters" placeholder="Optional" value={form.registrationNo ?? ""} onChange={(e) => setField("registrationNo", e.target.value)} className={inputClass} />
              </Field>
              <Field label="TIN Number *" id="tinNumber">
                <Input id="tinNumber" autoCapitalize="characters" placeholder="e.g. 0012345678" value={form.tinNumber ?? ""} onChange={(e) => setField("tinNumber", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Business Country *" id="countryCode" className="md:col-span-2">
                <select
                  id="countryCode"
                  autoComplete="country"
                  value={form.countryCode}
                  onChange={(e) => setField("countryCode", e.target.value.toUpperCase())}
                  className={`w-full border px-3 text-base font-medium sm:text-sm ${inputClass}`}
                >
                  {SELLER_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                      {c.flag} {c.name} ({c.code})
                    </option>
                  ))}
                  {!SELLER_COUNTRIES.some((c) => c.code === form.countryCode) && (
                    <option value={form.countryCode} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                      🌍 {form.countryCode}
                    </option>
                  )}
                </select>
              </Field>
            </div>
          ) : null}

          {activeStep.key === "location" ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
              <Field label="Region *" id="region">
                <Input id="region" autoComplete="address-level1" placeholder="e.g. Addis Ababa" value={form.region ?? ""} onChange={(e) => setField("region", e.target.value)} className={inputClass} />
              </Field>
              <Field label="City *" id="city">
                <Input id="city" autoComplete="address-level2" placeholder="e.g. Addis Ababa" value={form.city ?? ""} onChange={(e) => setField("city", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Address Line 1 *" id="addressLine1">
                <Input id="addressLine1" autoComplete="address-line1" placeholder="Street address" value={form.addressLine1 ?? ""} onChange={(e) => setField("addressLine1", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Address Line 2" id="addressLine2">
                <Input id="addressLine2" autoComplete="address-line2" placeholder="Suite, floor, etc. (optional)" value={form.addressLine2 ?? ""} onChange={(e) => setField("addressLine2", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Phone *" id="phone">
                <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+251 9XX XXX XXX" value={form.phone ?? ""} onChange={(e) => setField("phone", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Email *" id="email">
                <Input id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="company@example.com" value={form.email ?? ""} onChange={(e) => setField("email", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Website" id="website" className="md:col-span-2">
                <Input id="website" inputMode="url" autoComplete="url" autoCapitalize="none" placeholder="https://example.com (optional)" value={form.website ?? ""} onChange={(e) => setField("website", e.target.value)} className={inputClass} />
              </Field>
            </div>
          ) : null}

          {activeStep.key === "verification" ? (
            <div className="space-y-4 sm:space-y-5">
              <SwitchCard
                id="submitForVerification"
                checked={form.submitForVerification}
                onChange={(checked) => setField("submitForVerification", checked)}
                title="Submit for verification now"
                description="Or add them later from your dashboard."
              />

              <section
                aria-labelledby="verification-documents-heading"
                className="rounded-2xl border border-[#e5e7eb] bg-[#f9fafb]/50 p-3.5 dark:border-white/10 dark:bg-white/[0.02] sm:p-5"
              >
                <div className="mb-3 sm:mb-4">
                  <p id="verification-documents-heading" className="flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
                    <ShieldCheck className="h-4 w-4 text-[#16a34a]" aria-hidden />
                    Verification Documents
                  </p>
                  <p className="mt-0.5 text-xs text-[#6b7280] dark:text-slate-400">
                    Take a photo or upload a PDF.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-2">
                  <DocumentUpload
                    id="businessLicense"
                    label="Business License"
                    requirement={documentRequirement}
                    file={documents.businessLicense}
                    onChange={(file) => updateDocuments((prev) => ({ ...prev, businessLicense: file }))}
                  />
                  <DocumentUpload
                    id="tinCertificate"
                    label="TIN Certificate"
                    requirement={documentRequirement}
                    file={documents.tinCertificate}
                    onChange={(file) => updateDocuments((prev) => ({ ...prev, tinCertificate: file }))}
                  />
                </div>

                <div className="mt-4 border-t border-[#e5e7eb] pt-4 dark:border-white/10">
                  <p className="text-sm font-semibold text-[#374151] dark:text-slate-300">
                    Other supporting documents
                  </p>
                  <p className="mt-0.5 text-xs text-[#9ca3af] dark:text-slate-500">Optional, up to 3.</p>
                  <div className="mt-2.5 space-y-2.5">
                    {supportingDocuments.map((file, index) => (
                      <DocumentUpload
                        key={`supporting-doc-${index}`}
                        id={`supportingDocument-${index + 1}`}
                        label={`Supporting Document ${index + 1}`}
                        file={file}
                        onChange={(next) =>
                          updateDocuments((prev) => ({
                            ...prev,
                            // Removing a file drops its slot, keeping at least one.
                            supportingDocuments:
                              !next && prev.supportingDocuments.length > 1
                                ? prev.supportingDocuments.filter((_, fileIndex) => fileIndex !== index)
                                : prev.supportingDocuments.map((existing, fileIndex) => (fileIndex === index ? next : existing)),
                          }))
                        }
                      />
                    ))}
                  </div>
                  {canAddSupportingDocument ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDocuments((prev) => ({ ...prev, supportingDocuments: [...prev.supportingDocuments, null] }))}
                      className="mt-2 h-10 rounded-lg px-2 text-[#16a34a] hover:bg-[#16a34a]/5 hover:text-[#15803d] dark:text-green-400"
                    >
                      <Plus className="mr-1 h-4 w-4" aria-hidden />
                      Add another document
                    </Button>
                  ) : null}
                </div>
              </section>

              <SwitchCard
                id="applyTrustBadge"
                checked={form.applyTrustBadge}
                onChange={(checked) => setField("applyTrustBadge", checked)}
                title="Apply for trust badge"
                description="Request a trust badge review."
              />
            </div>
          ) : null}

          {/* Alerts */}
          {error ? (
            <Alert ref={errorRef} variant="destructive" className="mt-5 scroll-mb-48 scroll-mt-28 rounded-xl sm:mt-6">
              <AlertDescription>
                {error}
                {draftCompanyId ? (
                  <button type="button" onClick={openDashboard} className="ml-2 font-semibold underline">
                    Continue to dashboard and finish verification later
                  </button>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}
          {success ? (
            <Alert className="mt-5 rounded-xl border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-300 sm:mt-6">
              <AlertDescription className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                {success}
              </AlertDescription>
            </Alert>
          ) : null}

          {/* Navigation Buttons: pinned above the mobile tab bar on phones. */}
          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-6 flex items-center gap-3 border-t border-[#e5e7eb] bg-white px-4 py-3 shadow-[0_-6px_16px_rgba(15,23,42,0.05)] dark:border-white/10 dark:bg-[#10141f] sm:static sm:mx-0 sm:mt-8 sm:justify-between sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-6 sm:shadow-none sm:dark:bg-transparent">
            <Button
              type="button"
              variant="outline"
              onClick={goBack}
              disabled={stepIndex === 0 || loading}
              className={`h-12 shrink-0 rounded-xl border-[#e5e7eb] px-4 transition-all duration-200 hover:bg-[#f9fafb] dark:border-white/10 dark:hover:bg-white/5 sm:h-9 sm:px-5 ${
                stepIndex === 0 ? "max-sm:hidden" : ""
              }`}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back
            </Button>
            {stepIndex < steps.length - 1 ? (
              <Button
                type="button"
                onClick={goNext}
                disabled={loading}
                className="h-12 flex-1 rounded-xl bg-[#16a34a] px-6 text-base font-semibold text-white shadow-md shadow-green-500/20 transition-all duration-200 hover:bg-[#15803d] hover:shadow-lg hover:shadow-green-500/25 active:scale-[0.98] sm:h-9 sm:flex-none sm:text-sm"
              >
                Continue
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={loading || payment.status === "verifying"}
                className="h-12 flex-1 rounded-xl bg-[#16a34a] px-6 text-base font-semibold text-white shadow-md shadow-green-500/20 transition-all duration-200 hover:bg-[#15803d] hover:shadow-lg hover:shadow-green-500/25 active:scale-[0.98] sm:h-9 sm:flex-none sm:text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Company...
                  </>
                ) : (
                  "Create Company"
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PaymentNotice({ payment, onRetry }: { payment: PaymentState; onRetry: () => void }) {
  const [cartItems] = useState(() => (typeof window !== "undefined" ? readCartItems() : []));
  const [trialIds] = useState(() => (typeof window !== "undefined" ? readTrialMarkets() : []));
  const trialTitles = trialIds.map((id) => SELLER_MARKET_STREAMS.find((stream) => stream.id === id)?.title ?? id);
  // The trial each chosen marketplace offers now (Package Manager → Free trial).
  const trialSettings = useTrialSettings(trialIds.length > 0);
  const trialRules = trialIds.flatMap((id) => {
    const rule = trialRuleForStream(id, trialSettings);
    return rule ? [rule] : [];
  });
  const sameTrial = trialRules.every((rule) => rule.days === trialRules[0].days && rule.posts === trialRules[0].posts);
  const trialLine = trialRules.length === 0
    ? null
    : sameTrial
      ? trialCardSummary(trialRules[0])
      : "Free posts on each marketplace · no payment needed";

  if (payment.status === "none") {
    if (cartItems.length === 0 && trialTitles.length === 0) return null;
    if (cartItems.length === 0) {
      return (
        <div role="status" className="rounded-xl border border-emerald-200/90 bg-emerald-50/70 px-3.5 py-3 sm:p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            <CreditCard className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Free trial · {trialTitles.join(", ")}</span>
          </p>
          {trialLine && (
            <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">{trialLine}</p>
          )}
        </div>
      );
    }
    return (
      <div role="status" className="rounded-xl border border-emerald-200/90 bg-emerald-50/70 px-3.5 py-3 sm:p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
          <CreditCard className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>Free package · {cartItems.map((p) => p.name).filter(Boolean).join(", ")}</span>
        </p>
        <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">Activated after review.</p>
      </div>
    );
  }
  if (payment.status === "verifying") {
    return (
      <div role="status" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm sm:p-4 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600" /> Confirming your payment…
      </div>
    );
  }
  if (payment.status === "error") {
    return (
      <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
        <p className="flex items-start gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{payment.message}</p>
        <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">Paid already? Retry. Otherwise, go back to payment.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>Retry confirmation</Button>
          <Button asChild size="sm" variant="ghost"><Link href="/seller-package-checkout">Go back to payment</Link></Button>
        </div>
      </div>
    );
  }
  const { receipt } = payment;
  return (
    <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 sm:p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
      <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
        <CreditCard className="h-4 w-4 shrink-0" /> Payment received · {formatPackagePrice(receipt.amountTotal, receipt.currency)}
      </p>
      <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
        {receipt.packages.map(pkg => pkg.name).join(", ")}
      </p>
    </div>
  );
}

function PaymentRequired({
  payment,
  hasPaidCart,
  onRetry,
}: {
  payment: PaymentState;
  hasPaidCart: boolean;
  onRetry: () => void;
}) {
  const [sellOpen, setSellOpen] = useState(false);
  return (
    <div className="mx-auto w-full max-w-xl">
      <SellerJourneyProgress current="Payment" />
      {payment.status === "error" ? (
        <PaymentNotice payment={payment} onRetry={onRetry} />
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#10141f]">
          <WalletCards className="mx-auto h-8 w-8 text-emerald-600" aria-hidden />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">Pay for your package first</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Business details come right after.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasPaidCart ? (
              <Button asChild className="bg-[#005a36] hover:bg-[#00472b]">
                <Link href="/seller-package-checkout">Continue to payment</Link>
              </Button>
            ) : null}
            <Button type="button" variant={hasPaidCart ? "outline" : "default"} onClick={() => setSellOpen(true)}>
              {hasPaidCart ? "Change packages" : "Choose a package"}
            </Button>
          </div>
        </div>
      )}
      <BecomeSellerModal isOpen={sellOpen} onClose={() => setSellOpen(false)} />
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * A document card with "Take photo" (phones and tablets: opens the rear camera)
 * and "Choose file". Once chosen, it shows the file name and size and a remove button.
 */
function DocumentUpload({
  id,
  label,
  requirement,
  file,
  onChange,
}: {
  id: string;
  label: string;
  requirement?: "Required" | "Optional";
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const hintId = `${id}-hint`;
  const pick = (input: HTMLInputElement) => {
    onChange(input.files?.[0] ?? null);
    // Lets the same file be chosen again after removing it.
    input.value = "";
  };
  const action =
    "flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#16a34a]/40 peer-focus-visible:ring-offset-1";
  return (
    <div
      className={`min-w-0 rounded-xl border transition-colors duration-200 ${
        file
          ? "border-[#16a34a]/40 bg-[#f0fdf4] dark:border-green-500/30 dark:bg-green-500/10"
          : "border-dashed border-[#d1d5db] bg-white dark:border-white/15 dark:bg-white/[0.03]"
      }`}
    >
      <div className="flex items-center gap-3 p-3 pb-2.5">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
            file
              ? "bg-[#16a34a] text-white"
              : "bg-[#16a34a]/10 text-[#16a34a] dark:bg-green-500/15 dark:text-green-400"
          }`}
          aria-hidden
        >
          {file ? <FileCheck2 className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold text-[#111827] dark:text-white">
            {label}
            {requirement ? (
              <span
                className={`rounded-full px-1.5 py-px text-[10px] font-bold uppercase tracking-wide ${
                  requirement === "Required"
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                }`}
              >
                {requirement}
              </span>
            ) : null}
          </span>
          <span id={hintId} className="mt-0.5 block truncate text-xs text-[#6b7280] dark:text-slate-400">
            {file ? `${file.name} · ${formatFileSize(file.size)}` : "Photo or PDF"}
          </span>
        </span>
        {file ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Remove ${label}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>
      <div className="flex gap-2 px-3 pb-3">
        {/* Phones and touch devices; desktops have no camera to point at a document. */}
        <span className="hidden flex-1 max-sm:flex pointer-coarse:flex">
          <input
            id={`${id}-camera`}
            type="file"
            accept="image/*"
            capture="environment"
            aria-label={`${label}: take a photo`}
            aria-describedby={hintId}
            onChange={(e) => pick(e.target)}
            className="peer sr-only"
          />
          <label
            htmlFor={`${id}-camera`}
            className={`${action} bg-[#16a34a] text-white hover:bg-[#15803d]`}
          >
            <Camera className="h-4 w-4" aria-hidden />
            {file ? "Retake" : "Take photo"}
          </label>
        </span>
        <span className="flex flex-1">
          <input
            id={id}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
            aria-label={`${label}: choose a file`}
            aria-describedby={hintId}
            onChange={(e) => pick(e.target)}
            className="peer sr-only"
          />
          <label
            htmlFor={id}
            className={`${action} border border-[#16a34a]/30 bg-white text-[#16a34a] hover:bg-[#16a34a]/5 dark:border-green-500/30 dark:bg-transparent dark:text-green-400`}
          >
            <Upload className="h-4 w-4" aria-hidden />
            {file ? "Replace" : "Choose file"}
          </label>
        </span>
      </div>
    </div>
  );
}

/** A full-width option card with a switch; tapping anywhere on the card toggles it. */
function SwitchCard({
  id,
  checked,
  onChange,
  title,
  description,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description: string;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-all duration-200 sm:gap-4 sm:p-5 ${
        checked
          ? "border-[#16a34a]/40 bg-[#f0fdf4]/70 dark:border-green-500/30 dark:bg-green-500/[0.06]"
          : "border-[#e5e7eb] bg-white hover:border-[#16a34a]/30 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-green-500/30"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#111827] dark:text-white">{title}</span>
        <span className="mt-0.5 block text-xs text-[#6b7280] dark:text-slate-400">{description}</span>
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-[#16a34a]/40 peer-focus-visible:ring-offset-2 ${
          checked ? "bg-[#16a34a]" : "bg-[#d1d5db] dark:bg-white/20"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </label>
  );
}

function Field({
  id,
  label,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 sm:space-y-2 ${className ?? ""}`}>
      <Label htmlFor={id} className="text-sm font-semibold text-[#374151] dark:text-slate-300">
        {label}
      </Label>
      {children}
      {hint ? <p className="text-xs text-[#9ca3af] dark:text-slate-500">{hint}</p> : null}
    </div>
  );
}
