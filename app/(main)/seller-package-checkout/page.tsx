"use client";

import Script from "next/script";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { SellerJourneyProgress } from "@/features/onboarding/components/seller-journey-progress";
import { PaymentGuidanceCard, paymentErrorFromResponse, type PaymentErrorDetails } from "@/components/payment-guidance-dialog";
import { useChapaCheckoutTab } from "@/components/chapa-checkout-tab";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";
import { formatPackagePrice, formatTerm, SELLER_PACKAGE_CART_KEY, type SellerPackageCartItem } from "@/lib/seller-package-cart";
import {
  isSellerPaymentCountry,
  saveSellerPaymentCountry,
  SELLER_CHECKOUT_REQUEST_KEY,
  type SellerCheckoutRequest,
} from "@/lib/seller-onboarding-journey";
import { WORLD_COUNTRIES } from "@/lib/countries";
import { canStartCheckout } from "@/lib/payments/checkout-providers";
import { resolveMarketStreamDestination } from "@/lib/seller-market-streams";

type EmbeddedCheckout = { mount: (selector: string) => void; destroy: () => void };
type StripeBrowser = { initEmbeddedCheckout: (options: { clientSecret: string }) => Promise<EmbeddedCheckout> };
type CheckoutConfig = { clientSecret: string; publishableKey: string };
type PageError = { message: string; existingSeller?: boolean; details?: PaymentErrorDetails };
type PaymentProvider = "STRIPE" | "CHAPA" | "ARIFPAY";

declare global {
  interface Window { Stripe?: (publishableKey: string) => StripeBrowser }
}

function readCheckoutRequest(): SellerCheckoutRequest | null {
  try {
    const stored = JSON.parse(sessionStorage.getItem(SELLER_CHECKOUT_REQUEST_KEY) ?? "null");
    if (stored && Array.isArray(stored.planIds) && stored.planIds.length && typeof stored.destination === "string") {
      return stored;
    }
  } catch {
    // ignore
  }

  // Fallback to localStorage cart & market selection if available
  try {
    const cart = JSON.parse(localStorage.getItem(SELLER_PACKAGE_CART_KEY) ?? "[]");
    const storedMarkets = JSON.parse(localStorage.getItem("trade_et_seller_selected_markets") ?? "[]");
    if (Array.isArray(cart) && cart.length > 0) {
      const destination = Array.isArray(storedMarkets) && storedMarkets.length > 0
        ? resolveMarketStreamDestination(storedMarkets)
        : "/onboarding/local-ecommerce";
      const hasCard = cart.some((item: SellerPackageCartItem) => item.currency === "USD");
      return {
        planIds: cart.map((item: SellerPackageCartItem) => item.planId),
        marketIds: cart.map((item: SellerPackageCartItem) => item.marketId),
        destination,
        paymentType: hasCard ? "STRIPE" : "LOCAL_ADMIN",
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function readCartLines(planIds: string[]): SellerPackageCartItem[] {
  try {
    const cart = JSON.parse(localStorage.getItem(SELLER_PACKAGE_CART_KEY) ?? "[]");
    if (Array.isArray(cart)) {
      const filtered = cart.filter((item: SellerPackageCartItem) => planIds.includes(item.planId));
      return filtered.length > 0 ? filtered : cart;
    }
    return [];
  } catch {
    return [];
  }
}

export default function SellerPackageCheckoutPage() {
  const [scriptReady, setScriptReady] = useState(() => typeof window !== "undefined" && Boolean(window.Stripe));
  const [request, setRequest] = useState<SellerCheckoutRequest | null>(null);
  const [businessCountry, setBusinessCountry] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider | null>(null);
  const [lines, setLines] = useState<SellerPackageCartItem[]>([]);
  const [cancelled, setCancelled] = useState(false);
  const [config, setConfig] = useState<CheckoutConfig | null>(null);
  const [checkoutMounted, setCheckoutMounted] = useState(false);
  const [error, setError] = useState<PageError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [chapaLoading, setChapaLoading] = useState(false);
  const [arifpayLoading, setArifpayLoading] = useState(false);
  const chapaTab = useChapaCheckoutTab();
  // Change packages reopens the package step with the current selection.
  const [changingPackages, setChangingPackages] = useState(false);
  const checkoutRef = useRef<EmbeddedCheckout | null>(null);
  const initializingRef = useRef(false);

  const retry = useCallback(() => {
    checkoutRef.current?.destroy();
    checkoutRef.current = null;
    initializingRef.current = false;
    setCheckoutMounted(false);
    setConfig(null);
    setError(null);
    setCancelled(false);
    window.history.replaceState(null, "", window.location.pathname);
    setScriptReady(Boolean(window.Stripe));
    setAttempt(value => value + 1);
  }, []);

  // Browser-only state is read after mount to keep hydration stable.
  useEffect(() => {
    const stored = readCheckoutRequest();
    setRequest(stored);
    setBusinessCountry(
      isSellerPaymentCountry(stored?.businessCountryCode)
        ? stored.businessCountryCode
        : null,
    );
    setLines(stored ? readCartLines(stored.planIds) : []);
    setCancelled(new URLSearchParams(window.location.search).get("status") === "cancelled");
    if (!stored) setError({ message: "Your package selection has expired. Please choose your packages again." });
  }, []);

  // Create the Stripe Checkout Session for global market transactions
  useEffect(() => {
    if (!request || !businessCountry || selectedProvider !== "STRIPE" || cancelled || config) return;
    const checkout = request;
    const controller = new AbortController();
    async function loadCheckoutConfig() {
      try {
        const response = await fetch("/api/seller-onboarding/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planIds: checkout.planIds,
            marketIds: checkout.marketIds,
            destination: checkout.destination,
            businessCountryCode: businessCountry,
          }),
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));
        if (response.status === 409 && /seller workspace/i.test(data.error ?? "")) {
          setError({ message: data.error, existingSeller: true });
          return;
        }
        // No publishable key configured or key mismatch: the server returned Stripe's hosted page instead.
        if (response.ok && typeof data.url === "string") {
          window.location.assign(data.url);
          return;
        }
        if (!response.ok || !data.clientSecret || !data.publishableKey) {
          throw new Error(data.error || "Card payment could not be started.");
        }
        if (!controller.signal.aborted) setConfig({ clientSecret: data.clientSecret, publishableKey: data.publishableKey });
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError({ message: cause instanceof Error ? cause.message : "The payment page could not be loaded." });
        }
      }
    }
    void loadCheckoutConfig();
    return () => controller.abort();
  }, [attempt, businessCountry, cancelled, config, request, selectedProvider]);

  useEffect(() => {
    if (!scriptReady || !config || error || initializingRef.current || checkoutRef.current) return;
    initializingRef.current = true;
    let cancelledMount = false;
    async function mountCheckout() {
      try {
        if (!window.Stripe) throw new Error("Stripe.js did not load.");
        const checkout = await window.Stripe(config!.publishableKey).initEmbeddedCheckout({ clientSecret: config!.clientSecret });
        if (cancelledMount) return checkout.destroy();
        checkoutRef.current = checkout;
        checkout.mount("#seller-package-checkout");
        setCheckoutMounted(true);
      } catch (cause) {
        if (!cancelledMount) setError({ message: cause instanceof Error ? cause.message : "The secure payment form could not be loaded." });
      }
    }
    void mountCheckout();
    return () => { cancelledMount = true; };
  }, [config, error, scriptReady]);

  useEffect(() => {
    if (checkoutMounted || error || cancelled || !request || !businessCountry || selectedProvider !== "STRIPE") return;
    const timeout = window.setTimeout(() => {
      setError({ message: "The secure payment form is taking too long to load. Check your connection and retry." });
    }, 20_000);
    return () => window.clearTimeout(timeout);
  }, [attempt, businessCountry, cancelled, checkoutMounted, error, request, selectedProvider]);

  useEffect(() => () => checkoutRef.current?.destroy(), []);

  const totals = lines.reduce<Record<string, number>>((sum, line) => {
    const currency = line.currency ?? "USD";
    sum[currency] = (sum[currency] ?? 0) + (line.price ?? 0);
    return sum;
  }, {});

  const startChapaCheckout = async () => {
    if (!request || businessCountry !== "ET" || chapaLoading) return;
    setSelectedProvider("CHAPA");
    setChapaLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/seller-onboarding/chapa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...request, businessCountryCode: businessCountry }),
      });
      const data = await response.json().catch(() => ({}));
      // Already paid for these packages: never charge again, continue instead.
      if (data?.code === "PAYMENT_RECEIVED") {
        const status = await fetch("/api/user/seller-status").then((res) => res.json()).catch(() => null);
        window.location.assign(typeof status?.onboardingResumePath === "string" ? status.onboardingResumePath : "/mydashboard");
        return;
      }
      if (!response.ok || typeof data.checkoutUrl !== "string") {
        const details = paymentErrorFromResponse(data, "Chapa payment could not be started.");
        setError({ message: details.message, details });
        setChapaLoading(false);
        return;
      }
      chapaTab.launch(data);
    } catch (cause) {
      setError({ message: cause instanceof Error ? cause.message : "Chapa payment could not be started." });
      setChapaLoading(false);
    }
  };

  const startArifpayCheckout = async () => {
    if (!request || businessCountry !== "ET" || arifpayLoading) return;
    setSelectedProvider("ARIFPAY");
    setArifpayLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/seller-onboarding/arifpay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...request, businessCountryCode: businessCountry }),
      });
      const data = await response.json().catch(() => ({}));
      if (data?.code === "PAYMENT_RECEIVED") {
        const status = await fetch("/api/user/seller-status").then((res) => res.json()).catch(() => null);
        window.location.assign(typeof status?.onboardingResumePath === "string" ? status.onboardingResumePath : "/mydashboard");
        return;
      }
      if (!response.ok || typeof data.checkoutUrl !== "string") {
        const details = paymentErrorFromResponse(data, "ArifPay payment could not be started.");
        setError({ message: details.message, details });
        setArifpayLoading(false);
        return;
      }
      window.location.assign(data.checkoutUrl);
    } catch (cause) {
      setError({ message: cause instanceof Error ? cause.message : "ArifPay payment could not be started." });
      setArifpayLoading(false);
    }
  };

  const selectBusinessCountry = (country: string) => {
    checkoutRef.current?.destroy();
    checkoutRef.current = null;
    initializingRef.current = false;
    setCheckoutMounted(false);
    setConfig(null);
    setSelectedProvider(null);
    setBusinessCountry(country);
    saveSellerPaymentCountry(country);
    if (request) {
      const updated = { ...request, businessCountryCode: country };
      setRequest(updated);
      try {
        sessionStorage.setItem(SELLER_CHECKOUT_REQUEST_KEY, JSON.stringify(updated));
      } catch {
        // The in-memory choice is enough for the current checkout.
      }
    }
    setError(null);
  };

  const startStripeCheckout = () => {
    setError(null);
    setSelectedProvider("STRIPE");
  };

  const loadingMessage = !config
    ? "Preparing your secure checkout…"
    : !scriptReady
      ? "Connecting securely to Stripe…"
      : "Loading the payment form…";

  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-16 pt-6 sm:pt-8 dark:bg-slate-950">
      <Script
        id="stripe-js"
        src="https://js.stripe.com/v3/"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setError({ message: "Stripe.js could not be downloaded. Check your connection and retry." })}
      />
      <div className="mx-auto max-w-4xl">
        <SellerJourneyProgress current="Payment" />

        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold text-slate-950 dark:text-white">Pay for your seller packages</h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                After payment you add your business details and open your seller dashboard.
              </p>
            </div>
          </div>

          {lines.length > 0 && (
            <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <ul className="divide-y divide-slate-100 dark:divide-slate-800" aria-label="Packages to pay">
                {lines.map(line => (
                  <li key={`${line.marketId}-${line.planId}`} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{line.name ?? "Seller package"}</p>
                      <p className="text-xs text-slate-500">
                        {formatTerm(line.termMonths ?? 1, line.termDays)}
                        {line.maxListings ? ` · ${line.maxListings} product listings` : ""}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-slate-900 dark:text-white">{formatPackagePrice(line.price ?? 0, line.currency ?? "USD")}</p>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
                <span className="text-sm font-bold text-slate-900 dark:text-white">Total due now</span>
                <span className="text-right">
                  {Object.entries(totals).map(([currency, total]) => (
                    <span key={currency} className="block text-base font-extrabold text-[#005a36] dark:text-emerald-400">{formatPackagePrice(total, currency)}</span>
                  ))}
                </span>
              </div>
            </div>
          )}

          {request && !cancelled && (
            <fieldset className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <legend className="mb-2 px-1 text-sm font-bold text-slate-900 dark:text-white">Where is your business based?</legend>
              <label htmlFor="business-country" className="sr-only">Business country</label>
              <select
                id="business-country"
                value={businessCountry ?? ""}
                onChange={event => selectBusinessCountry(event.target.value)}
                className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="" disabled>Select your country</option>
                {WORLD_COUNTRIES.map(country => (
                  <option key={country.code} value={country.code}>{country.name}</option>
                ))}
              </select>
            </fieldset>
          )}

          {request && businessCountry && !cancelled && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-bold text-slate-900 dark:text-white">Choose how you want to pay</p>
                {businessCountry === "ET" && <button
                  type="button"
                  disabled={chapaLoading}
                  onClick={() => void startChapaCheckout()}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#005a36] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {chapaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <WalletCards className="h-4 w-4" />}
                  {chapaLoading ? "Opening Chapa…" : "Pay with Chapa"}
                </button>}
                {businessCountry === "ET" && canStartCheckout("ARIFPAY") && process.env.NEXT_PUBLIC_ARIFPAY_ENABLED === "true" && (
                  <button
                    type="button"
                    disabled={arifpayLoading}
                    onClick={() => void startArifpayCheckout()}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {arifpayLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <WalletCards className="h-4 w-4" />}
                    {arifpayLoading ? "Opening ArifPay…" : "Pay with ArifPay"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={startStripeCheckout}
                  aria-pressed={selectedProvider === "STRIPE"}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <CreditCard className="h-4 w-4" /> Pay with card
                </button>
              </div>
            </div>
          )}
        </div>

        {!request && !error ? (
          <div role="status" className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-700" /> Loading your packages…
          </div>
        ) : (!businessCountry || !selectedProvider) && !cancelled && !error ? null : selectedProvider === "CHAPA" && !error ? (
          <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            Opening Chapa&apos;s secure checkout…
          </div>
        ) : selectedProvider === "ARIFPAY" && !error ? (
          <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            Opening ArifPay&apos;s secure checkout…
          </div>
        ) : cancelled ? (
          <div role="status" className="rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm dark:border-amber-900 dark:bg-slate-900">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Payment was cancelled. You have not been charged.</p>
            <p className="mt-1 text-xs text-slate-500">Your package selection is kept. Choose a payment method to try again.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => { setSelectedProvider(null); retry(); }} className="inline-flex items-center gap-2 rounded-lg bg-[#005a36] px-4 py-2 text-sm font-semibold text-white"><RefreshCw className="h-4 w-4" /> Try again</button>
              <button type="button" onClick={() => setChangingPackages(true)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"><ArrowLeft className="h-4 w-4" /> Change packages</button>
            </div>
          </div>
        ) : error?.existingSeller ? (
          <div role="alert" className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{error.message}</p>
            <Link href="/mydashboard/seller/packages" className="mt-4 inline-flex rounded-lg bg-[#005a36] px-4 py-2 text-sm font-semibold text-white">Open seller packages</Link>
          </div>
        ) : error ? (
          <div className="space-y-3">
            <PaymentGuidanceCard
              error={error.details ?? { message: error.message }}
              onSwitchToStripe={
                request && (selectedProvider === "CHAPA" || selectedProvider === "ARIFPAY")
                  ? () => {
                      setSelectedProvider("STRIPE");
                      retry();
                    }
                  : undefined
              }
              onRetry={
                request
                  ? () => {
                      if (selectedProvider === "CHAPA" || selectedProvider === "ARIFPAY") setSelectedProvider(null);
                      retry();
                    }
                  : undefined
              }
              onClose={() => {
                setError(null);
                if (selectedProvider === "CHAPA" || selectedProvider === "ARIFPAY") setSelectedProvider(null);
              }}
            />
            <button type="button" onClick={() => setChangingPackages(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
              <ArrowLeft className="h-4 w-4" aria-hidden /> Change packages
            </button>
          </div>
        ) : selectedProvider === "STRIPE" ? (
          <div className="relative min-h-[540px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {!checkoutMounted && (
              <div role="status" className="absolute inset-x-0 top-16 flex flex-col items-center justify-center gap-3 text-sm text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
                <span>{loadingMessage}</span>
              </div>
            )}
            <div id="seller-package-checkout" className="relative z-10" />
          </div>
        ) : (
          <div className="relative min-h-[540px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {!checkoutMounted && (
              <div role="status" className="absolute inset-x-0 top-16 flex flex-col items-center justify-center gap-3 text-sm text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
                <span>{loadingMessage}</span>
              </div>
            )}
            <div id="seller-package-checkout" className="relative z-10" />
          </div>
        )}
      </div>
      <BecomeSellerModal
        isOpen={changingPackages}
        onClose={() => setChangingPackages(false)}
        initialStep="packages"
        initialSelectedMarkets={request?.marketIds}
        initialCountryCode={businessCountry ?? undefined}
      />
    </main>
  );
}
