"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PackageCard, PackageData } from "@/components/package-card";
import { PackageDetailModal } from "@/components/package-detail-modal";
import { PackagePaymentStatus } from "@/components/package-payment-status";
import { useChapaCheckoutTab } from "@/components/chapa-checkout-tab";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Sparkles, PhoneCall, Loader2, Zap, AlertCircle, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  NETWORK_PAYMENT_ERROR,
  PaymentGuidanceDialog,
  paymentErrorFromResponse,
  type PaymentErrorDetails,
} from "@/components/payment-guidance-dialog";
import {
  PackageRecommendationFeature,
  BUYER_PACKAGE_FEATURES,
  SELLER_SUPPLIER_FEATURES,
  isValidBuyerPackageUpgrade,
  recommendBuyerPackage,
  recommendPackageForFeature,
} from "@/lib/buyer-package-upgrade";
import { countryPurchaseRefusal, type PackagePaymentGateway } from "@/lib/seller-country-markets";
import { canStartCheckout } from "@/lib/payments/checkout-providers";

/** Splits companies by whether their registered country allows this track and payment method. */
function companiesAllowedFor(companies: CheckoutCompany[], track: string, gateway: PackagePaymentGateway | undefined) {
  const rule = { marketplaces: track === "LOCAL_B2B" ? ["LOCAL_B2B"] : [], gateway };
  const allowed = companies.filter((c) => !countryPurchaseRefusal(c.countryCode, rule));
  const refusal = allowed.length === 0 && companies.length > 0 ? countryPurchaseRefusal(companies[0].countryCode, rule) : null;
  return { allowed, refusal };
}

type CheckoutCompany = {
  id: string;
  displayName: string;
  legalName: string;
  status: string;
  countryCode: string;
  role: "OWNER" | "ADMIN";
  subscription: {
    status: "ACTIVE" | "PENDING";
    packageName: string;
  } | null;
};

export default function ServicePackagesPage() {
  const { toast } = useToast();
  const [selectedTrack, setSelectedTrack] = useState<"ALL" | "INTERNATIONAL_B2B" | "LOCAL_B2B">("INTERNATIONAL_B2B");
  const [selectedAudience, setSelectedAudience] = useState<"SELLER" | "BUYER">("SELLER");
  const [currencyMode, setCurrencyMode] = useState<"ETB" | "USD">("ETB");
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [paymentGuidance, setPaymentGuidance] = useState<{
    error: PaymentErrorDetails;
    pkg: PackageData;
    provider: "STRIPE" | "CHAPA" | "ARIFPAY";
    companyId?: string;
  } | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<{
    id?: string;
    packageId: string;
    endDate?: string;
    status?: "ACTIVE" | "PENDING";
    package?: PackageData;
  } | null>(null);
  const [requestedFeature, setRequestedFeature] = useState<PackageRecommendationFeature | null>(null);
  const [continueTo, setContinueTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedPkgForLead, setSelectedPkgForLead] = useState<PackageData | null>(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedPkgForDetail, setSelectedPkgForDetail] = useState<PackageData | null>(null);
  const [checkoutPackage, setCheckoutPackage] = useState<PackageData | null>(null);
  const [checkoutCompanies, setCheckoutCompanies] = useState<CheckoutCompany[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [companyAction, setCompanyAction] = useState<"PAY" | "CHAPA" | "ARIFPAY" | "REQUEST">("PAY");
  // Registered country per company, so bank transfer is offered only where allowed.
  const [companyCountries, setCompanyCountries] = useState<Record<string, string>>({});
  const rememberCountries = (companies: CheckoutCompany[]) =>
    setCompanyCountries((current) => ({ ...current, ...Object.fromEntries(companies.map((c) => [c.id, c.countryCode])) }));
  const localPaymentAllowed = (companyId: string) =>
    !countryPurchaseRefusal(companyCountries[companyId], { gateway: "MANUAL" });

  const daysRemaining = currentSubscription?.endDate
    ? Math.ceil((new Date(currentSubscription.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const isExpiringSoon = daysRemaining !== null && daysRemaining > 0 && daysRemaining <= 30;

  const [isBuyerVisiting, setIsBuyerVisiting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const track = params.get("track");
    if (track === "LOCAL_B2B" || track === "INTERNATIONAL_B2B") {
      setSelectedTrack(track);
    }
    const audience = params.get("audience");
    if (audience === "BUYER") {
      setIsBuyerVisiting(true);
    }
    const feature = params.get("feature");
    if (SELLER_SUPPLIER_FEATURES.includes(feature as (typeof SELLER_SUPPLIER_FEATURES)[number])) {
      setRequestedFeature(feature as (typeof SELLER_SUPPLIER_FEATURES)[number]);
    }
    const next = params.get("continue");
    if (next?.startsWith("/") && !next.startsWith("//")) setContinueTo(next);
  }, []);

  const recommendedPackage = useMemo(
    () =>
      requestedFeature
        ? recommendPackageForFeature(packages, requestedFeature)
        : null,
    [packages, requestedFeature]
  );

  const requestedFeatureLabel = requestedFeature
    ? {
        buyerCanViewSupplierProfiles: "view supplier profiles",
        buyerCanUnlockSupplierContacts: "unlock supplier contacts",
        buyerCanMessageSuppliers: "message suppliers",
        sellerCanViewProfiles: "view supplier profiles as a seller",
        sellerCanAccessSupplierContacts: "access supplier contacts as a seller",
      }[requestedFeature]
    : null;

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ audience: selectedAudience });
      if (selectedTrack !== "ALL") query.set("track", selectedTrack);
      if (requestedFeature) query.set("feature", requestedFeature);
      const res = await fetch(`/api/packages?${query.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setPackages(data.packages || []);
        setCurrentSubscription(data.currentSubscription || null);
        if (data.catalogContext?.audience === "BUYER" || data.catalogContext?.audience === "SELLER") {
          setSelectedAudience(data.catalogContext.audience);
        }
        if (data.catalogContext?.detectedCurrency === "USD") {
          setCurrencyMode("USD");
        }
      }
    } catch (err) {
      console.error("Failed to load packages:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedAudience, selectedTrack, requestedFeature]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const chapaTab = useChapaCheckoutTab();

  const startStripeCheckout = async (pkg: PackageData, companyId?: string) => {
    setPurchasingId(pkg.id);
    try {
      const response = await fetch("/api/packages/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id,
          currency: currencyMode,
          ...(companyId ? { companyId } : {}),
          returnTo: `${window.location.pathname}${window.location.search}`,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.url) {
        window.location.href = data.url;
      } else {
        setPaymentGuidance({
          error: paymentErrorFromResponse(data, "Please review your company and package selection."),
          pkg,
          provider: "STRIPE",
          companyId,
        });
      }
    } catch (err) {
      console.error("Payment error:", err);
      setPaymentGuidance({ error: NETWORK_PAYMENT_ERROR, pkg, provider: "STRIPE", companyId });
    } finally {
      setPurchasingId(null);
    }
  };

  const startChapaCheckout = async (pkg: PackageData, companyId: string) => {
    setPurchasingId(pkg.id);
    try {
      const response = await fetch("/api/payments/chapa/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id,
          companyId,
          returnTo: `${window.location.pathname}${window.location.search}`,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.checkoutUrl) {
        chapaTab.launch(data);
      } else {
        setPaymentGuidance({
          error: paymentErrorFromResponse(data, "Please review your company and package selection."),
          pkg,
          provider: "CHAPA",
          companyId,
        });
      }
    } catch (err) {
      console.error("Chapa payment error:", err);
      setPaymentGuidance({ error: NETWORK_PAYMENT_ERROR, pkg, provider: "CHAPA", companyId });
    } finally {
      setPurchasingId(null);
    }
  };

  const startArifpayCheckout = async (pkg: PackageData, companyId: string) => {
    setPurchasingId(pkg.id);
    try {
      const response = await fetch("/api/payments/arifpay/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: pkg.id, companyId, returnTo: `${window.location.pathname}${window.location.search}` }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.checkoutUrl) window.location.assign(data.checkoutUrl);
      else setPaymentGuidance({ error: paymentErrorFromResponse(data, "Please review your company and package selection."), pkg, provider: "ARIFPAY", companyId });
    } catch (err) {
      console.error("ArifPay payment error:", err);
      setPaymentGuidance({ error: NETWORK_PAYMENT_ERROR, pkg, provider: "ARIFPAY", companyId });
    } finally {
      setPurchasingId(null);
    }
  };

  const handleOnlinePayment = async (pkg: PackageData, provider: "STRIPE" | "CHAPA" | "ARIFPAY") => {
    const startCheckout = provider === "CHAPA" ? startChapaCheckout : provider === "ARIFPAY" ? startArifpayCheckout : startStripeCheckout;
    if (pkg.audience === "BUYER") {
      if (provider === "STRIPE") await startStripeCheckout(pkg);
      return;
    }

    const packageTrack =
      pkg.track ||
      (selectedTrack === "LOCAL_B2B" || selectedTrack === "INTERNATIONAL_B2B"
        ? selectedTrack
        : null);
    if (!packageTrack) {
      toast({
        title: "Choose a service",
        description: "Select Local B2B or International B2B before continuing.",
        variant: "destructive",
      });
      return;
    }

    setPurchasingId(pkg.id);
    try {
      const response = await fetch(`/api/packages/checkout-context?track=${packageTrack}`);
      const data = await response.json().catch(() => ({}));
      const returnUrl = `/packages?track=${packageTrack}`;

      if (response.status === 401) {
        window.location.href = `/sign-in?callbackUrl=${encodeURIComponent(returnUrl)}`;
        return;
      }
      if (!response.ok) {
        throw new Error(data.error || "Could not verify your company setup.");
      }

      const listed = (data.companies || []) as CheckoutCompany[];
      rememberCountries(listed);
      const { allowed: companies, refusal } = companiesAllowedFor(listed, packageTrack, provider);
      if (refusal) {
        toast({ title: "Not available for your business country", description: refusal, variant: "destructive" });
        return;
      }
      if (companies.length === 0) {
        if (data.hasTrackCompany) {
          toast({
            title: "Owner or admin required",
            description: "Ask a company owner or admin to purchase this package for the company.",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Complete your company setup",
          description: `Create your ${packageTrack === "LOCAL_B2B" ? "Local B2B" : "International B2B"} company profile before purchasing.`,
        });
        window.location.href = `${data.setupUrl}?callbackUrl=${encodeURIComponent(returnUrl)}`;
        return;
      }

      const availableCompanies = companies.filter((company) => !company.subscription);
      if (availableCompanies.length === 0) {
        toast({
          title: "Company package already exists",
          description:
            "Each eligible company already has an active package or a package awaiting activation for this service.",
        });
        return;
      }

      if (availableCompanies.length === 1) {
        await startCheckout(pkg, availableCompanies[0].id);
        return;
      }

      setCheckoutPackage(pkg);
      setCheckoutCompanies(availableCompanies);
      setSelectedCompanyId(availableCompanies[0].id);
      setCompanyAction(provider === "CHAPA" ? "CHAPA" : provider === "ARIFPAY" ? "ARIFPAY" : "PAY");
    } catch (error) {
      toast({
        title: "Couldn't verify company setup",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  const handlePayWithCard = (pkg: PackageData) => handleOnlinePayment(pkg, "STRIPE");
  const handlePayWithChapa = (pkg: PackageData) => handleOnlinePayment(pkg, "CHAPA");
  const handlePayWithArifpay = (pkg: PackageData) => handleOnlinePayment(pkg, "ARIFPAY");

  const submitPackageRequest = async (pkg: PackageData, companyId?: string) => {
    setPurchasingId(pkg.id);
    try {
      const response = await fetch("/api/company/packages/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: pkg.id, ...(companyId ? { companyId } : {}) }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = `/sign-in?callbackUrl=${encodeURIComponent(
          `${window.location.pathname}${window.location.search}`
        )}`;
        return;
      }
      if (!response.ok) throw new Error(data.error || "Could not submit your package request.");

      toast({
        title: "Request sent for approval",
        description: data.message || "The admin team can now review your pending package request.",
      });
      await fetchPackages();
    } catch (error) {
      toast({
        title: "Couldn't send package request",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  const handleRequestApproval = async (pkg: PackageData) => {
    const packageTrack = pkg.track || (selectedTrack === "ALL" ? null : selectedTrack);
    if (!packageTrack) {
      toast({ title: "Choose a service", description: "Select a service before requesting approval." });
      return;
    }

    setPurchasingId(pkg.id);
    try {
      const response = await fetch(`/api/packages/checkout-context?track=${packageTrack}`);
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = `/sign-in?callbackUrl=${encodeURIComponent(
          `${window.location.pathname}${window.location.search}`
        )}`;
        return;
      }
      if (!response.ok) throw new Error(data.error || "Could not verify your company setup.");

      const listed = (data.companies || []) as CheckoutCompany[];
      rememberCountries(listed);
      const { allowed, refusal } = companiesAllowedFor(listed, packageTrack, Number(pkg.price) > 0 ? "MANUAL" : undefined);
      if (refusal) {
        toast({ title: "Not available for your business country", description: refusal, variant: "destructive" });
        return;
      }
      const companies = allowed.filter((company) => !company.subscription);
      if (companies.length === 0) {
        if (data.hasTrackCompany) {
          throw new Error("Each eligible company already has an active or pending package, or requires an owner/admin to submit the request.");
        }
        toast({
          title: "Complete your company setup",
          description: `Create your ${packageTrack === "LOCAL_B2B" ? "Local B2B" : "International B2B"} company profile before requesting this package.`,
        });
        const returnUrl = `/packages?audience=SELLER&track=${packageTrack}`;
        window.location.href = `${data.setupUrl}?callbackUrl=${encodeURIComponent(returnUrl)}`;
        return;
      }
      if (companies.length === 1) {
        await submitPackageRequest(pkg, companies[0].id);
        return;
      }

      setCheckoutPackage(pkg);
      setCheckoutCompanies(companies);
      setSelectedCompanyId(companies[0].id);
      setCompanyAction("REQUEST");
    } catch (error) {
      toast({
        title: "Couldn't send package request",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPurchasingId(null);
    }
  };

  const handleSubscribe = (pkg: PackageData) => void handleRequestApproval(pkg);

  const handleOpenLeadModal = (pkg?: PackageData) => {
    setSelectedPkgForLead(pkg || null);
    setLeadModalOpen(true);
  };

  const handleInspectDetails = (pkg: PackageData) => {
    setSelectedPkgForDetail(pkg);
    setDetailModalOpen(true);
  };

  const priceValue = selectedPkgForLead?.price
    ? typeof selectedPkgForLead.price === "number"
      ? selectedPkgForLead.price.toLocaleString()
      : selectedPkgForLead.price
    : "";

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 text-foreground flex flex-col justify-between font-sans">
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-12 sm:pb-16 space-y-10 sm:space-y-12">
        {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="secondary" className="px-4 py-1.5 bg-primary/10 text-primary border-primary/20 text-xs sm:text-sm font-medium rounded-full gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" /> Official TradeEthiopia Membership Packages
        </Badge>
        <h1 className="text-3xl sm:text-[2.75rem] sm:leading-tight font-semibold tracking-tight bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text">
          Empowering Ethiopian Businesses to Connect, Trade & Grow
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
          Connect with verified buyers, gain marketplace visibility, and grow through the live packages managed by TradeEthiopia.
        </p>
      </div>

      <PackagePaymentStatus onActivated={fetchPackages} continueHref={continueTo} />

      {isBuyerVisiting && (
        <div className="mx-auto max-w-3xl rounded-3xl border border-emerald-300 bg-emerald-50/90 p-5 text-center shadow-xs dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="flex items-center justify-center gap-2 text-emerald-800 dark:text-emerald-300 font-medium text-sm">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Buyer Sourcing Is Completely Free
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 max-w-2xl mx-auto">
            You do not need to purchase a package as a buyer. Supplier profiles, contact details, product inquiries, and messaging are completely free. TradeEthiopia packages below are for registered seller companies looking to post products and receive leads.
          </p>
          <div className="mt-3">
            <Link
              href="/marketplace/b2b"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-emerald-800 underline hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-emerald-100"
            >
              Start Sourcing for Free &rarr;
            </Link>
          </div>
        </div>
      )}

      {requestedFeatureLabel && (
        <div className="mx-auto max-w-3xl rounded-3xl border border-blue-200 bg-blue-50 p-5 text-center dark:border-blue-800 dark:bg-blue-950/40">
          <h2 className="text-base font-semibold text-blue-950 dark:text-blue-100">
            Choose a package that lets you {requestedFeatureLabel}
          </h2>
          <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
            {currentSubscription?.status === "ACTIVE"
              ? recommendedPackage
                ? `${recommendedPackage.name} is the lowest-priced valid upgrade that keeps your current benefits.`
                : "No available package currently adds this feature without reducing your existing benefits. Please contact our sourcing desk."
              : recommendedPackage
                ? `${recommendedPackage.name} is the lowest-priced package that includes this feature.`
                : "No active package currently includes this feature. Please contact our sourcing desk."}
          </p>
        </div>
      )}

      {isExpiringSoon && (
        <div className="max-w-3xl mx-auto rounded-3xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 sm:p-5 flex items-center gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="h-10 w-10 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                ⚠️ Package Membership Expiring Soon ({daysRemaining} days remaining)
              </h3>
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Your current access remains active. A new card payment becomes available after this package expires.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-2xl flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex-1 flex w-full rounded-2xl border bg-card p-1.5 shadow-sm">
          {[
            { value: "ALL" as const, label: "All Packages" },
            { value: "INTERNATIONAL_B2B" as const, label: "International B2B" },
            { value: "LOCAL_B2B" as const, label: "Local B2B" },
          ].map((track) => (
            <Button
              key={track.value}
              type="button"
              variant={selectedTrack === track.value ? "default" : "ghost"}
              onClick={() => {
                setSelectedTrack(track.value);
                if (track.value === "INTERNATIONAL_B2B") setCurrencyMode("USD");
              }}
              className="flex-1 rounded-xl font-medium text-xs"
            >
              {track.label}
            </Button>
          ))}
        </div>

        {/* Currency Switcher Toggle */}
        <div className="flex items-center justify-center rounded-2xl border bg-card p-1.5 shadow-sm shrink-0">
          <Button
            type="button"
            variant={currencyMode === "ETB" ? "default" : "ghost"}
            size="sm"
            onClick={() => setCurrencyMode("ETB")}
            className="rounded-xl text-xs font-medium px-3 py-1.5 h-8"
          >
            ETB (Br)
          </Button>
          <Button
            type="button"
            variant={currencyMode === "USD" ? "default" : "ghost"}
            size="sm"
            onClick={() => setCurrencyMode("USD")}
            className="rounded-xl text-xs font-medium px-3 py-1.5 h-8"
          >
            USD ($)
          </Button>
        </div>
      </div>

      {/* Packages Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading service packages...</p>
        </div>
      ) : (
        <>
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-semibold tracking-tight">
              {selectedTrack === "ALL" ? "All Membership Packages" : selectedTrack === "LOCAL_B2B" ? "Local B2B Packages" : "International B2B Packages"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Prices, limits, benefits, and availability are loaded directly from the active package catalog.
            </p>
          </div>
          {packages.length === 0 ? (
            <div className="rounded-2xl border border-dashed py-16 text-center text-sm text-muted-foreground">
              No active packages are currently available for this business track.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
              {packages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  displayCurrency={currencyMode}
                  isCurrentPlan={
                    currentSubscription?.status === "ACTIVE" && currentSubscription.packageId === pkg.id
                  }
                  isPendingPlan={
                    currentSubscription?.status === "PENDING" && currentSubscription.packageId === pkg.id
                  }
                  hasActivePlan={
                    currentSubscription?.status === "ACTIVE" &&
                    (selectedAudience === "SELLER" || currentSubscription.packageId === pkg.id)
                  }
                  activePlanName={currentSubscription?.package?.name}
                  isRecommended={recommendedPackage?.id === pkg.id}
                  isUpgrade={
                    currentSubscription?.status === "ACTIVE" &&
                    pkg.audience === "BUYER" &&
                    Boolean(currentSubscription.package) &&
                    isValidBuyerPackageUpgrade(currentSubscription.package!, pkg)
                  }
                  upgradeBlocked={
                    currentSubscription?.status === "ACTIVE" &&
                    pkg.audience === "BUYER" &&
                    currentSubscription.packageId !== pkg.id &&
                    Boolean(currentSubscription.package) &&
                    !isValidBuyerPackageUpgrade(currentSubscription.package!, pkg)
                  }
                  purchaseBlockedReason={
                    currentSubscription?.status === "PENDING" &&
                    currentSubscription.packageId !== pkg.id
                      ? `Waiting for ${currentSubscription.package?.name || "your selected package"} to activate`
                      : undefined
                  }
                  onPayWithCard={handlePayWithCard}
                  onPayWithChapa={handlePayWithChapa}
                  onPayWithArifpay={canStartCheckout("ARIFPAY") && process.env.NEXT_PUBLIC_ARIFPAY_ENABLED === "true" ? handlePayWithArifpay : undefined}
                  purchasing={purchasingId === pkg.id}
                  onRequestLeadCallback={(pkg) => void handleRequestApproval(pkg)}
                  onInspectDetails={handleInspectDetails}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Lead Capture Callout Banner */}
      <div className="rounded-3xl border border-primary/20 bg-gradient-to-r from-primary/10 via-background to-secondary/30 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2 text-center md:text-left max-w-xl">
          <div className="flex items-center justify-center md:justify-start gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <h3 className="text-xl font-semibold tracking-tight text-foreground">Need Custom Sourcing or Package Assistance?</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Want to subscribe or speak with our sales desk? Leave your contact details or chat on WhatsApp (+251 904 944 444).
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Button
            onClick={() => handleOpenLeadModal()}
            size="lg"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 py-6 rounded-2xl shadow-lg gap-2"
          >
            <PhoneCall className="w-5 h-5" /> Contact Sales Sourcing Desk
          </Button>
        </div>
      </div>

      {/* Trust & Guarantee Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 text-center">
        <div className="p-6 rounded-2xl border bg-card space-y-2">
          <ShieldCheck className="w-8 h-8 text-primary mx-auto" />
          <h4 className="font-semibold text-foreground">Verified Buyers & Suppliers</h4>
          <p className="text-xs text-muted-foreground">Access 12 to 20+ verified buyer leads and direct contact privileges per year.</p>
        </div>
        <div className="p-6 rounded-2xl border bg-card space-y-2">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
          <h4 className="font-semibold text-foreground">Physical Expo & Matchmaking</h4>
          <p className="text-xs text-muted-foreground">Gain physical booth access and invitations to local and international B2B expos.</p>
        </div>
        <div className="p-6 rounded-2xl border bg-card space-y-2">
          <PhoneCall className="w-8 h-8 text-emerald-500 mx-auto" />
          <h4 className="font-semibold text-foreground">Dedicated Sourcing Desk</h4>
          <p className="text-xs text-muted-foreground">Direct phone (+251 904 944 444) and WhatsApp sales activation for every package.</p>
        </div>
      </div>

      {/* Full Details Modal */}
      <PackageDetailModal
        pkg={selectedPkgForDetail}
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedPkgForDetail(null);
        }}
        onSubscribe={handleSubscribe}
        onRequestLeadCallback={(pkg) => void handleRequestApproval(pkg)}
        isCurrentPlan={
          currentSubscription?.status === "ACTIVE" &&
          currentSubscription.packageId === selectedPkgForDetail?.id
        }
      />

      {/* Sales Lead Capture & Contact Modal */}
      <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setSelectedPkgForLead(null);
        }}
        defaultItemRequested={
          selectedPkgForLead ? `Subscription Request for ${selectedPkgForLead.name}` : ""
        }
        defaultAmount={selectedPkgForLead ? `${priceValue} ETB / Year` : ""}
        source="PACKAGE_UPGRADE"
      />

      <AlertDialog
        open={!!checkoutPackage}
        onOpenChange={(open) => {
          if (!open) {
            setCheckoutPackage(null);
            setCheckoutCompanies([]);
            setSelectedCompanyId("");
            setCompanyAction("PAY");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Choose the company {companyAction === "REQUEST" ? "requesting" : "purchasing"} this package
            </AlertDialogTitle>
            <AlertDialogDescription>
              The subscription and its marketplace access will belong to the selected company.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="space-y-1.5 text-sm font-semibold">
            Company
            <select
              value={selectedCompanyId}
              onChange={(event) => setSelectedCompanyId(event.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"
            >
              {checkoutCompanies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.displayName} ({company.role.toLowerCase()})
                </option>
              ))}
            </select>
          </label>
          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCheckoutPackage(null);
                setCheckoutCompanies([]);
                setSelectedCompanyId("");
                setCompanyAction("PAY");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!selectedCompanyId || !checkoutPackage}
              onClick={() => {
                if (!checkoutPackage || !selectedCompanyId) return;
                const selectedPackage = checkoutPackage;
                const companyId = selectedCompanyId;
                const action = companyAction;
                setCheckoutPackage(null);
                setCheckoutCompanies([]);
                setSelectedCompanyId("");
                setCompanyAction("PAY");
                if (action === "REQUEST") {
                  void submitPackageRequest(selectedPackage, companyId);
                } else if (action === "CHAPA") {
                  void startChapaCheckout(selectedPackage, companyId);
                } else if (action === "ARIFPAY") {
                  void startArifpayCheckout(selectedPackage, companyId);
                } else {
                  void startStripeCheckout(selectedPackage, companyId);
                }
              }}
            >
              {companyAction === "REQUEST" ? "Send for approval" : "Continue to payment"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PaymentGuidanceDialog
        isOpen={paymentGuidance !== null}
        onClose={() => setPaymentGuidance(null)}
        error={paymentGuidance?.error}
        packageName={paymentGuidance?.pkg.name}
        onSwitchToStripe={
          paymentGuidance?.provider === "CHAPA"
            ? () => {
                const { pkg, companyId } = paymentGuidance;
                setPaymentGuidance(null);
                void startStripeCheckout(pkg, companyId);
              }
            : undefined
        }
        onSwitchToChapa={
          paymentGuidance?.provider === "STRIPE" && paymentGuidance.companyId && paymentGuidance.pkg.audience !== "BUYER"
            && localPaymentAllowed(paymentGuidance.companyId)
            ? () => {
                const { pkg, companyId } = paymentGuidance;
                setPaymentGuidance(null);
                if (companyId) void startChapaCheckout(pkg, companyId);
              }
            : undefined
        }
        onRetry={
          paymentGuidance && (paymentGuidance.provider === "STRIPE" || paymentGuidance.companyId)
            ? () => {
                const { pkg, companyId, provider } = paymentGuidance;
                setPaymentGuidance(null);
                if (provider === "CHAPA" && companyId) void startChapaCheckout(pkg, companyId);
                else if (provider === "ARIFPAY" && companyId) void startArifpayCheckout(pkg, companyId);
                else void startStripeCheckout(pkg, companyId);
              }
            : undefined
        }
        bankTransfer={
          paymentGuidance?.companyId && paymentGuidance.pkg.audience !== "BUYER" && localPaymentAllowed(paymentGuidance.companyId)
            ? { companyId: paymentGuidance.companyId, packageId: paymentGuidance.pkg.id }
            : undefined
        }
      />
      </div>

      <MarketplaceFooter />
    </div>
  );
}
