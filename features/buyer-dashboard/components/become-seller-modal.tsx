"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { sellIntentHref } from "@/lib/sell-intent";
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Crown,
  Globe,
  Loader2,
  MessageSquareText,
  Network,
  Shield,
  Store,
  X,
} from "lucide-react";
import {
  SELLER_MARKET_STREAMS,
  resolveMarketStreamFromPathname,
  resolveMarketStreamDestination,
  resolveSellerModeDashboard,
  type SellerMarketStream,
} from "@/lib/seller-market-streams";
import {
  isEthiopiaCountry,
  getAvailableMarketStreamsForCountry,
  getCountryByCode,
  SELLER_COUNTRY_STORAGE_KEY,
  DEFAULT_SELLER_COUNTRY_CODE,
} from "@/lib/seller-country-markets";
import { CountryFlag } from "@/components/country-flag";
import {
  clearSavedPackageCart,
  formatPackagePrice,
  formatPackageTitle,
  formatMarketplaceLabel,
  formatServiceLabel,
  formatTerm,
  getAllAccessPackages,
  getPackagesForMarket,
  getSellerCartTotals,
  MONTHS_TO_BILLING_PERIOD,
  SELLER_PACKAGE_CATALOG_URL,
  SELLER_PACKAGE_CART_KEY,
  type RawLivePackage,
  type SellerPackageCartItem,
} from "@/lib/seller-package-cart";
import {
  saveSellerPaymentCountry,
  SELLER_CHECKOUT_REQUEST_KEY,
  splitCartByPaymentChannel,
  type SellerCheckoutRequest,
} from "@/lib/seller-onboarding-journey";

import {
  TRIAL_CARD_TITLE,
  TRIAL_CHOICE_ID,
  isTrialStream,
  saveTrialMarkets,
  trialCardDetail,
  trialCardSummary,
  trialRuleForStream,
} from "@/lib/seller-onboarding-trial";
import { useTrialSettings } from "@/lib/use-trial-settings";
import { PlanScroller } from "./plan-scroller";

type JourneyStep = "markets" | "packages" | "review";

const TRACK_MARKETS: Record<string, string[]> = {
  LOCAL_B2B: ["local_b2b"],
  INTERNATIONAL_B2B: ["international_b2b"],
};

interface BecomeSellerModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultStream?: string;
  initialSelectedMarkets?: string[];
  initialStep?: JourneyStep;
  initialCountryCode?: string;
}

function renderStreamIcon(iconType: SellerMarketStream["iconType"]) {
  switch (iconType) {
    case "store":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#005a36] text-white shadow-xs">
          <Store className="h-4.5 w-4.5 stroke-[2.2]" />
        </span>
      );
    case "anchor":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef0fb] text-[#3b497b] dark:bg-indigo-950/50 dark:text-indigo-300">
          <Anchor className="h-4.5 w-4.5 stroke-[2]" />
        </span>
      );
    case "warehouse":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f5fa] text-[#2c5270] dark:bg-sky-950/50 dark:text-sky-300">
          <Building2 className="h-4.5 w-4.5 stroke-[2]" />
        </span>
      );
    case "globe":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef5fb] text-[#2563eb] dark:bg-blue-950/50 dark:text-blue-300">
          <Globe className="h-4.5 w-4.5 stroke-[2]" />
        </span>
      );
    case "network":
    default:
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f4f8] text-[#475569] dark:bg-slate-800 dark:text-slate-300">
          <Network className="h-4.5 w-4.5 stroke-[2]" />
        </span>
      );
  }
}

const MARKET_ICONS: Record<SellerMarketStream["iconType"], typeof Store> = {
  store: Store,
  anchor: Anchor,
  warehouse: Building2,
  globe: Globe,
  network: Network,
};

/** Markets step icon: one neutral style, brand green once the market is chosen. */
function MarketIcon({ iconType, active }: { iconType: SellerMarketStream["iconType"]; active: boolean }) {
  const Icon = MARKET_ICONS[iconType] ?? Network;
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
        active
          ? "bg-[#005a36] text-white"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  );
}

/** Services listed on a plan card on phones; the rest sit behind "+N more". */
const MOBILE_SERVICE_PREVIEW = 4;

/** The round selection mark on a plan card. */
function RadioMark({ checked }: { checked: boolean }) {
  return checked ? (
    <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#005a36] text-white shadow-xs">
      <Check className="h-3 w-3 stroke-[3]" />
    </span>
  ) : (
    <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border border-slate-300 dark:border-slate-700" />
  );
}

const JOURNEY_STEPS = ["markets", "packages", "review"] as const;
const JOURNEY_STEP_LABELS = { markets: "Markets", packages: "Plans", review: "Review" } as const;

function getBadgeClasses(variant: SellerMarketStream["badgeVariant"]) {
  switch (variant) {
    case "emerald":
      return "bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800";
    case "indigo":
      return "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800";
    case "sky":
      return "bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800";
    case "purple":
      return "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800";
    case "slate":
    default:
      return "bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  }
}

export function BecomeSellerModal({
  isOpen,
  onClose,
  defaultStream = "local_market",
  initialSelectedMarkets,
  initialStep,
  initialCountryCode,
}: BecomeSellerModalProps) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [, startTransition] = useTransition();

  const [sellerCountry, setSellerCountry] = useState<string>(() => {
    if (initialCountryCode) return initialCountryCode;
    if (typeof window !== "undefined") {
      return localStorage.getItem(SELLER_COUNTRY_STORAGE_KEY) || DEFAULT_SELLER_COUNTRY_CODE;
    }
    return DEFAULT_SELLER_COUNTRY_CODE;
  });

  const isEth = isEthiopiaCountry(sellerCountry);
  const countryObj = getCountryByCode(sellerCountry);
  const availableStreams = useMemo(
    () => getAvailableMarketStreamsForCountry(sellerCountry),
    [sellerCountry]
  );

  const contextualDefault = resolveMarketStreamFromPathname(pathname) ?? defaultStream;
  const initialMarketsForCountry = availableStreams.map((s) => s.id);
  const validContextual = availableStreams.some((s) => s.id === contextualDefault)
    ? contextualDefault
    : initialMarketsForCountry[0] ?? "local_market";

  const [selectedMarkets, setSelectedMarkets] = useState<string[]>(() =>
    initialSelectedMarkets && initialSelectedMarkets.length > 0
      ? initialSelectedMarkets.filter((m) => availableStreams.some((s) => s.id === m))
      : [validContextual]
  );
  const [selectionPathname, setSelectionPathname] = useState(pathname);
  const [step, setStep] = useState<JourneyStep>(initialStep ?? "markets");
  const [selectedPackageIdsByMarket, setSelectedPackageIdsByMarket] = useState<Record<string, string>>({});
  const [premiumSelected, setPremiumSelected] = useState(false);
  const [selectedAllAccessPackageId, setSelectedAllAccessPackageId] = useState<string | null>(null);
  const [coveredMarkets, setCoveredMarkets] = useState<string[]>([]);
  // Whether the signed-in user already has a seller company (null = checking).
  const [hasCompany, setHasCompany] = useState<boolean | null>(null);
  // Paid for packages but has no company yet: business details are next.
  const [resumingOnboarding, setResumingOnboarding] = useState(false);

  if (!isOpen && selectionPathname !== pathname) {
    setSelectionPathname(pathname);
    setSelectedMarkets([validContextual]);
  }
  const closeJourney = useCallback(() => {
    setStep("markets");
    onClose();
  }, [onClose]);

  // Apply the starting country, step and markets each time the modal opens.
  // Done during render on the open transition (like the pathname sync above)
  // rather than in an effect, so it costs no extra render and is not re-run
  // when the parent passes a new array for the same values.
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      const country = initialCountryCode
        ?? (typeof window !== "undefined" ? localStorage.getItem(SELLER_COUNTRY_STORAGE_KEY) : null);
      if (country) setSellerCountry(country);
      setResumingOnboarding(false);
      if (initialStep) setStep(initialStep);
      if (initialSelectedMarkets && initialSelectedMarkets.length > 0) {
        setSelectedMarkets(initialSelectedMarkets);
      }
      // Reopened to change packages: keep the packages chosen before.
      if (initialStep && initialStep !== "markets" && typeof window !== "undefined") {
        try {
          const saved = JSON.parse(localStorage.getItem(SELLER_PACKAGE_CART_KEY) ?? "[]");
          if (Array.isArray(saved)) {
            const allAccess = saved.find((item: { marketId?: string }) => item?.marketId === "all_markets");
            setPremiumSelected(Boolean(allAccess));
            if (allAccess?.planId) setSelectedAllAccessPackageId(allAccess.planId);
            setSelectedPackageIdsByMarket(Object.fromEntries(
              saved
                .filter((item: { marketId?: unknown; planId?: unknown }) =>
                  typeof item?.marketId === "string" && typeof item?.planId === "string" && item.marketId !== "all_markets")
                .map((item: { marketId: string; planId: string }) => [item.marketId, item.planId]),
            ));
            const markets = saved
              .map((item: { marketId?: unknown }) => item?.marketId)
              .filter((id: unknown): id is string => typeof id === "string" && id !== "all_markets");
            if (!initialSelectedMarkets?.length && markets.length) setSelectedMarkets(markets);
          }
        } catch {
          // No saved selection: start from the defaults.
        }
      }
    }
  }

  // Lock body scroll when modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Escape key listener
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeJourney();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeJourney, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (!session?.user?.id) return;

    const controller = new AbortController();
    fetch("/api/packages/me", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const active = (data?.subscriptions ?? []).filter(
          (subscription: { effectiveStatus?: string; audience?: string }) =>
            subscription.effectiveStatus === "ACTIVE" && subscription.audience === "SELLER",
        );
        const covered = active.some((subscription: { packageName?: string }) => /premium/i.test(subscription.packageName ?? ""))
          ? SELLER_MARKET_STREAMS.map((market) => market.id)
          : Array.from(new Set<string>(active.flatMap((subscription: { track?: string }) => TRACK_MARKETS[subscription.track ?? ""] ?? [])));
        setCoveredMarkets(covered);
        setSelectedMarkets((current) => {
          const allowed = current.filter((id) => availableStreams.some((s) => s.id === id));
          const uncovered = allowed.filter((marketId) => !covered.includes(marketId));
          if (uncovered.length) return uncovered;
          const fallback = availableStreams.find((market) => !covered.includes(market.id));
          return fallback ? [fallback.id] : [];
        });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [isOpen, session?.user?.id]);

  // Choosing Seller Mode is the whole step for an existing seller: they go
  // straight to the seller dashboard and never back through plans. The
  // marketplace is chosen later, on Post Product.
  const openSellerDashboard = useEffectEvent(() => {
    clearSavedPackageCart();
    closeJourney();
    startTransition(() => {
      router.push(resolveSellerModeDashboard(resolveMarketStreamFromPathname(pathname) ?? undefined));
    });
  });

  // Packages already paid: never offer them again, finish business details.
  const openOnboardingResume = useEffectEvent((path: string) => {
    closeJourney();
    startTransition(() => {
      router.push(path);
    });
  });

  // Checked once per open; the redirect reads the latest router/pathname.
  useEffect(() => {
    if (!isOpen || !session?.user?.id) return;
    const controller = new AbortController();
    fetch("/api/user/seller-status", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const sellerHasCompany = Boolean(data?.hasCompany);
        const resumePath = typeof data?.onboardingResumePath === "string" ? data.onboardingResumePath : null;
        if (!sellerHasCompany && resumePath?.startsWith("/onboarding/")) {
          setResumingOnboarding(true);
          openOnboardingResume(resumePath);
          return;
        }
        setHasCompany(sellerHasCompany);
        if (sellerHasCompany) openSellerDashboard();
      })
      .catch(() => {
        if (!controller.signal.aborted) setHasCompany(false);
      });
    return () => controller.abort();
  }, [isOpen, session?.user?.id]);

  const toggleMarket = (marketId: string) => {
    setSelectedMarkets((prev) => {
      if (prev.includes(marketId)) {
        return prev.filter((id) => id !== marketId);
      }
      return [...prev, marketId];
    });
  };

  const isLoggedIn = Boolean(session?.user?.id);

  const [livePackages, setLivePackages] = useState<RawLivePackage[]>([]);
  // Admin-managed free trial per marketplace (Package Manager → Free trial).
  const trialSettings = useTrialSettings(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    fetch(SELLER_PACKAGE_CATALOG_URL, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.packages && Array.isArray(data.packages)) {
          setLivePackages(data.packages);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [isOpen]);

  const uncoveredMarkets = availableStreams.filter(
    (market) => !coveredMarkets.includes(market.id),
  );
  const allAccessPackages = getAllAccessPackages(livePackages).filter(pkg =>
    livePackages.some(plan => plan.id === pkg.id && plan.isActive !== false),
  );
  const canSelectAllAccess = allAccessPackages.length > 0;
  const allAccessSelected = canSelectAllAccess && premiumSelected;

  const cart = useMemo<SellerPackageCartItem[]>(() => {
    if (allAccessSelected) {
      const allAccessList = getAllAccessPackages(livePackages);
      const chosen =
        allAccessList.find((p) => p.id === selectedAllAccessPackageId) ?? allAccessList[0];
      if (!chosen) return [];
      return [
        {
          marketId: "all_markets",
          planId: chosen.id,
          slug: chosen.slug,
          name: chosen.name,
          price: chosen.price,
          currency: chosen.currency,
          termMonths: chosen.termMonths,
          termDays: chosen.termDays,
          billingPeriod: MONTHS_TO_BILLING_PERIOD[chosen.termMonths] ?? "monthly",
          maxListings: chosen.maxListings,
        },
      ];
    }

    const items: SellerPackageCartItem[] = [];
    for (const marketId of selectedMarkets) {
      // The free trial is the default on trial marketplaces and adds nothing to pay.
      if (isTrialStream(marketId, trialSettings) && (selectedPackageIdsByMarket[marketId] ?? TRIAL_CHOICE_ID) === TRIAL_CHOICE_ID) continue;
      const marketPackages = getPackagesForMarket(marketId, livePackages);
      if (marketPackages.length === 0) continue;
      const chosenId = selectedPackageIdsByMarket[marketId];
      const chosen =
        marketPackages.find((p) => p.id === chosenId) ??
        marketPackages.find((p) => p.termMonths === 1) ??
        marketPackages[0];
      if (chosen) {
        items.push({
          marketId,
          planId: chosen.id,
          slug: chosen.slug,
          name: formatPackageTitle(chosen),
          price: chosen.price,
          currency: chosen.currency,
          termMonths: chosen.termMonths,
          termDays: chosen.termDays,
          billingPeriod: MONTHS_TO_BILLING_PERIOD[chosen.termMonths] ?? "monthly",
          maxListings: chosen.maxListings,
        });
      }
    }
    return items;
  }, [livePackages, allAccessSelected, selectedAllAccessPackageId, selectedMarkets, selectedPackageIdsByMarket, trialSettings]);

  const cartTotals = useMemo(() => getSellerCartTotals(cart), [cart]);
  const trialMarkets = useMemo(
    () =>
      allAccessSelected
        ? []
        : selectedMarkets.filter(
            (marketId) => isTrialStream(marketId, trialSettings) && (selectedPackageIdsByMarket[marketId] ?? TRIAL_CHOICE_ID) === TRIAL_CHOICE_ID,
          ),
    [allAccessSelected, selectedMarkets, selectedPackageIdsByMarket, trialSettings],
  );
  const cartByChannel = useMemo(() => splitCartByPaymentChannel(cart), [cart]);
  const paidItems = useMemo(() => [...cartByChannel.STRIPE, ...cartByChannel.LOCAL], [cartByChannel]);
  const hasPaidItems = paidItems.length > 0;

  if (!isOpen) return null;

  const handleContinue = async () => {
    if (step === "markets") {
      setStep("packages");
      return;
    }
    if (step === "packages") {
      setStep("review");
      return;
    }
    // Journey: Packages → Payment / Approval → Business details → Seller dashboard.
    // The cart is settled when the business details form creates the company.
    const checkoutMarkets = allAccessSelected ? availableStreams.map(market => market.id) : selectedMarkets;
    const destination = resolveMarketStreamDestination(checkoutMarkets);
    let nextStep = "/seller-package-checkout";
    try {
      localStorage.setItem("trade_et_seller_selected_markets", JSON.stringify(checkoutMarkets));
      localStorage.setItem(SELLER_PACKAGE_CART_KEY, JSON.stringify(cart));
      saveTrialMarkets(trialMarkets, trialSettings);
      localStorage.setItem(SELLER_COUNTRY_STORAGE_KEY, sellerCountry);
      saveSellerPaymentCountry(sellerCountry);
      if (hasPaidItems) {
        const checkoutRequest: SellerCheckoutRequest = {
          planIds: paidItems.map((item) => item.planId),
          marketIds: paidItems.map((item) => item.marketId),
          destination,
          businessCountryCode: sellerCountry,
        };
        sessionStorage.setItem(SELLER_CHECKOUT_REQUEST_KEY, JSON.stringify(checkoutRequest));
        nextStep = "/seller-package-checkout";
      } else {
        sessionStorage.removeItem(SELLER_CHECKOUT_REQUEST_KEY);
        nextStep = destination;
      }
    } catch {
      // Storage unavailable: continue to the form; packages can be bought from the dashboard.
      nextStep = destination;
    }
    closeJourney();

    // Signed-out users sign in first and resume at the same step.
    const target = isLoggedIn ? nextStep : `/sign-in?callbackUrl=${encodeURIComponent(nextStep)}`;
    startTransition(() => {
      router.push(target);
    });
  };

  const selectedMarketTitles = availableStreams
    .filter((s) => selectedMarkets.includes(s.id))
    .map((s) => s.title)
    .join(", ");

  const tradeOfficerWhatsAppUrl = `https://wa.me/251904944444?text=${encodeURIComponent(
    `Hello TradeEthiopia Trade Officer, I am interested in selling on: ${
      selectedMarketTitles || "TradeEthiopia marketplaces"
    }. Could you guide me through seller onboarding?`
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Market"
      aria-describedby="become-seller-subtitle"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center"
    >
      {/* Backdrop */}
      <div
        onClick={closeJourney}
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300"
      />

      {/* Sheet / Modal Container */}
      <div
        className="relative z-10 w-full max-w-md sm:max-w-lg rounded-t-[28px] sm:rounded-3xl border-t sm:border border-slate-200/80 bg-white px-4 pt-3 sm:px-6 sm:pt-6 shadow-2xl dark:border-slate-800 dark:bg-[#0c182a] max-h-[92dvh] overflow-y-auto overscroll-contain transform transition-all duration-300 animate-in fade-in slide-in-from-bottom-5 sm:slide-in-from-bottom-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Pull-down Drag Handle */}
        <div className="flex justify-center pb-3 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={closeJourney}
          aria-label="Close dialog"
          className="absolute right-3 top-4 sm:right-4 sm:top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {!isLoggedIn ? (
          // Sign in first; this page then reopens the journey on the same market.
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 pb-6 text-center">
            {sessionPending ? (
              <Loader2 className="h-6 w-6 animate-spin text-[#005a36]" aria-label="Checking your account" />
            ) : (
              <>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Sign in to start selling</h2>
                <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">
                  Use your account or create one in a minute. You&apos;ll come straight back here.
                </p>
                <a
                  href={`/sign-in?callbackUrl=${encodeURIComponent(sellIntentHref(`${pathname}${typeof window !== "undefined" ? window.location.search : ""}`, selectedMarkets[0]))}`}
                  className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#005a36] px-6 text-sm font-semibold text-white hover:bg-[#00472b]"
                >
                  Sign in or create account
                </a>
              </>
            )}
          </div>
        ) : hasCompany !== false ? (
          // Checking the account, then (existing seller) opening the dashboard.
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 pb-6" role="status" aria-live="polite">
            <Loader2 className="h-6 w-6 animate-spin text-[#005a36]" aria-hidden />
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {hasCompany
                ? "Opening your seller dashboard…"
                : resumingOnboarding
                  ? "Payment received. Opening your business details…"
                  : "Checking your seller account…"}
            </span>
          </div>
        ) : (
        <>
        {/* Step progress */}
        <ol className="mb-4 flex items-center gap-1.5 pr-10" aria-label="Seller setup progress">
          {JOURNEY_STEPS.map((name, index) => {
            const current = JOURNEY_STEPS.indexOf(step);
            return (
              <li key={name} className="flex flex-1 flex-col gap-1.5" aria-current={index === current ? "step" : undefined}>
                <span className={`h-1 rounded-full transition-colors ${index <= current ? "bg-[#005a36]" : "bg-slate-200 dark:bg-slate-700"}`} />
                <span className={`text-[11px] font-medium ${index === current ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-500"}`}>
                  {index + 1}. {JOURNEY_STEP_LABELS[name]}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Header */}
        <div className="mb-4 text-left">
          <h2 id="become-seller-title" className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {step === "markets" ? "Where do you want to sell?" : step === "packages" ? "Choose a Plan" : "Review Your Order"}
          </h2>
          <p id="become-seller-subtitle" className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {step === "markets"
              ? "Select one or more marketplaces. You can add more later."
              : step === "packages"
                ? "Choose a package for your selected marketplaces."
                : "Confirm your package selections before payment."}
          </p>
        </div>

        {step === "markets" && <div className="mb-3 space-y-1.5" role="group" aria-labelledby="become-seller-title">
          {/* Country indicator banner */}
          <div className="mb-2 flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] text-emerald-900 border border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
            <span className="flex items-center gap-1.5 font-bold">
              <CountryFlag code={countryObj.code} className="h-3.5 w-5 rounded-xs object-cover border border-black/10 shrink-0" />
              <span>{countryObj.name} ({countryObj.code})</span>
            </span>
            <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              {isEth ? "Domestic Markets (ETB)" : "Cross-Border Markets (USD)"}
            </span>
          </div>

          {availableStreams.map((market) => {
            const isSelected = selectedMarkets.includes(market.id);
            const isCovered = coveredMarkets.includes(market.id);
            const checked = allAccessSelected || isSelected || isCovered;
            return (
              <button
                key={market.id}
                type="button"
                onClick={() => { setPremiumSelected(false); toggleMarket(market.id); }}
                disabled={isCovered}
                aria-pressed={checked}
                aria-label={isCovered ? `${market.title}, already included` : market.title}
                className={`group flex min-h-[48px] sm:min-h-[52px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#0c182a] ${
                  isCovered
                    ? "cursor-default border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20"
                    : checked
                      ? "cursor-pointer border-[#005a36] bg-emerald-50/40 ring-1 ring-[#005a36] dark:bg-emerald-950/20"
                      : "cursor-pointer border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-slate-700"
                }`}
              >
                <MarketIcon iconType={market.iconType} active={checked} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">{market.title}</span>
                    <span className={`rounded-full border px-1.5 py-0.2 text-[10px] font-medium leading-none ${getBadgeClasses(market.badgeVariant)}`}>
                      {market.badge}
                    </span>
                    {isCovered && (
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">Already included</span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-slate-500 dark:text-slate-400">{market.subtitle}</span>
                </span>

                {/* Multi-select checkbox indicator */}
                <span
                  aria-hidden="true"
                  className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    checked
                      ? "border-[#005a36] bg-[#005a36] text-white"
                      : "border-slate-300 bg-white group-hover:border-slate-400 dark:border-slate-600 dark:bg-slate-900"
                  }`}
                >
                  {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
          {canSelectAllAccess && (
            <button type="button" aria-label="All Access" aria-pressed={allAccessSelected}
              onClick={() => setPremiumSelected(selected => !selected)}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] ${allAccessSelected ? "border-[#005a36] bg-emerald-50 dark:bg-emerald-950/25" : "border-slate-200 dark:border-slate-700"}`}>
              <Crown className="h-5 w-5 text-amber-600" aria-hidden="true" />
              <span className="flex-1"><span className="block text-sm font-semibold">All Access</span><span className="block text-xs text-slate-500">One package for {availableStreams.length} marketplaces{!isEth && " · excludes Local Market and Local B2B"}</span></span>
              {allAccessSelected && <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />}
            </button>
          )}
          {uncoveredMarkets.length === 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
              <Check className="mx-auto mb-2 h-7 w-7 text-emerald-700" />
              <p className="font-semibold text-emerald-950 dark:text-emerald-200">All marketplaces are already included</p>
              <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">Your active package already gives you selling access everywhere.</p>
            </div>
          )}
        </div>}

        {step === "packages" && (
          <div className="mb-3.5 space-y-3">
            {/* All Access coverage follows the business country. */}
            {canSelectAllAccess && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setPremiumSelected((selected) => !selected)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPremiumSelected((selected) => !selected);
                }
              }}
              aria-pressed={premiumSelected}
              className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                premiumSelected
                  ? "border-2 border-[#005a36] bg-emerald-50/70 dark:bg-emerald-950/25"
                  : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900/40"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      premiumSelected
                        ? "bg-[#005a36] text-white"
                        : "bg-amber-50 text-amber-600 dark:bg-amber-950/40"
                    }`}
                  >
                    {premiumSelected ? <Check className="h-4 w-4" /> : <Crown className="h-4 w-4" />}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-950 dark:text-white">All Access</p>
                    <p className="text-[11px] text-slate-500">{availableStreams.length} marketplaces included{!isEth && " · excludes Local Market and Local B2B"}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block text-sm font-bold text-slate-950 dark:text-white">{formatPackagePrice(allAccessPackages[0].price, allAccessPackages[0].currency)}</span>
                  <span className="block text-[10px] text-slate-500">/ {formatTerm(allAccessPackages[0].termMonths, allAccessPackages[0].termDays)}</span>
                </div>
              </div>
            </div>
            )}

            {allAccessSelected ? (
              <div className="space-y-2 rounded-2xl border border-slate-200/90 bg-slate-50/50 p-3 sm:p-3.5 dark:border-slate-800 dark:bg-slate-900/30">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Select billing duration for All Access:
                </p>
                <div className="space-y-2">
                  {allAccessPackages.map((pkg) => {
                    const isSelected =
                      (selectedAllAccessPackageId ?? getAllAccessPackages(livePackages)[0]?.id) === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedAllAccessPackageId(pkg.id)}
                        className={`w-full text-left rounded-xl p-3 border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected
                            ? "border-2 border-[#005a36] bg-white dark:bg-[#0f1d32] shadow-xs ring-1 ring-[#005a36]/20"
                            : "border-slate-200/80 bg-white/90 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {formatTerm(pkg.termMonths, pkg.termDays)} Plan
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Access to {availableStreams.length} marketplaces · {pkg.maxListings} listings
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <span className="block text-xs sm:text-sm font-bold text-[#005a36] dark:text-emerald-400">
                              {formatPackagePrice(pkg.price, pkg.currency)}
                            </span>
                            <span className="block text-[9px] text-slate-500">
                              / {formatTerm(pkg.termMonths, pkg.termDays).toLowerCase()}
                            </span>
                          </div>
                          <div className="shrink-0">
                            {isSelected ? (
                              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#005a36] text-white shadow-xs">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </div>
                            ) : (
                              <div className="h-5 w-5 rounded-full border border-slate-300 dark:border-slate-700" />
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                {selectedMarkets.map((marketId) => {
                  const market = SELLER_MARKET_STREAMS.find((candidate) => candidate.id === marketId);
                  if (!market) return null;

                  const marketPackages = getPackagesForMarket(marketId, livePackages);
                  const trialRule = trialRuleForStream(marketId, trialSettings);
                  const offersTrial = trialRule !== null;
                  const currentSelectedId =
                    selectedPackageIdsByMarket[marketId] ??
                    (offersTrial ? TRIAL_CHOICE_ID : undefined) ??
                    marketPackages.find((p) => p.termMonths === 1)?.id ??
                    marketPackages[0]?.id;
                  const trialSelected = offersTrial && currentSelectedId === TRIAL_CHOICE_ID;
                  const chooseTrial = () => setSelectedPackageIdsByMarket((prev) => ({ ...prev, [marketId]: TRIAL_CHOICE_ID }));
                  const selectedPackage = trialSelected ? undefined : marketPackages.find((p) => p.id === currentSelectedId);
                  // Slides: the free trial (when offered) first, then each package.
                  const slideCount = (offersTrial ? 1 : 0) + marketPackages.length;
                  const selectedSlideIndex = trialSelected
                    ? 0
                    : (offersTrial ? 1 : 0) + Math.max(0, marketPackages.findIndex((p) => p.id === currentSelectedId));
                  // Phones: cards fill most of the row so the next one peeks in; sm+: full-width list.
                  const slideClass = slideCount > 1 ? "w-[84%] shrink-0 snap-start sm:w-full" : "w-full";

                  return (
                    <div
                      key={marketId}
                      className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-3 sm:p-3.5 dark:border-slate-800 dark:bg-slate-900/30 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-2 dark:border-slate-800">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {renderStreamIcon(market.iconType)}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white">
                                {market.title}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.2 text-[9px] font-medium border ${getBadgeClasses(
                                  market.badgeVariant
                                )}`}
                              >
                                {market.badge}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {market.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 shrink-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-2 py-0.5">
                          {marketPackages.length} {marketPackages.length === 1 ? "package" : "packages"}
                        </span>
                      </div>

                      {slideCount === 0 ? (
                        <p className="py-3 text-center text-xs text-muted-foreground">
                          No packages currently available for this market.
                        </p>
                      ) : (
                        <PlanScroller label={`${market.title} packages`} selectedIndex={selectedSlideIndex}>
                          {offersTrial && (
                            <div
                              role="radio"
                              tabIndex={0}
                              onClick={chooseTrial}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  chooseTrial();
                                }
                              }}
                              aria-checked={trialSelected}
                              aria-label={`Select the ${market.title} free trial`}
                              className={`${slideClass} cursor-pointer rounded-xl border p-3 text-left transition-all ${
                                trialSelected
                                  ? "border-2 border-[#005a36] bg-emerald-50/80 shadow-xs ring-1 ring-[#005a36]/20 dark:bg-emerald-950/30"
                                  : "border-emerald-200 bg-white/90 hover:border-emerald-300 dark:border-emerald-900 dark:bg-slate-900/60"
                              }`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5 sm:gap-3">
                                <div className="min-w-0 flex-1 pr-2">
                                  <span className="text-[13px] font-bold text-slate-900 dark:text-white">{TRIAL_CARD_TITLE}</span>
                                  <p className="mt-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">{trialRule ? trialCardSummary(trialRule) : null}</p>
                                  <p className="mt-1 line-clamp-3 text-[10px] leading-relaxed text-slate-500 sm:line-clamp-none dark:text-slate-400">{trialRule ? trialCardDetail(trialRule) : null}</p>
                                </div>
                                <span className="text-xs font-bold text-[#005a36] max-sm:order-last max-sm:basis-full max-sm:text-lg max-sm:leading-tight sm:text-sm dark:text-emerald-400">Free</span>
                                <RadioMark checked={trialSelected} />
                              </div>
                            </div>
                          )}
                          {marketPackages.map((pkg) => {
                            const isSelected = currentSelectedId === pkg.id;
                            const displayTitle = formatPackageTitle(pkg);
                            const services = pkg.services ?? [];
                            const hiddenOnPhone = services.length - MOBILE_SERVICE_PREVIEW;
                            return (
                              <div
                                key={pkg.id}
                                role="radio"
                                tabIndex={0}
                                onClick={() =>
                                  setSelectedPackageIdsByMarket((prev) => ({
                                    ...prev,
                                    [marketId]: pkg.id,
                                  }))
                                }
                                onKeyDown={event => {
                                  if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    setSelectedPackageIdsByMarket(prev => ({ ...prev, [marketId]: pkg.id }));
                                  }
                                }}
                                aria-checked={isSelected}
                                aria-label={`Select ${displayTitle} package`}
                                className={`${slideClass} text-left rounded-xl p-3 border transition-all flex flex-wrap items-start justify-between gap-x-3 gap-y-2 sm:gap-3 cursor-pointer ${
                                  isSelected
                                    ? "border-2 border-[#005a36] bg-white dark:bg-[#0f1d32] shadow-xs ring-1 ring-[#005a36]/20"
                                    : "border-slate-200/80 bg-white/90 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                                }`}
                              >
                                <div className="min-w-0 flex-1 pr-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="line-clamp-2 text-[13px] font-bold text-slate-900 sm:line-clamp-none dark:text-white">
                                      {displayTitle}
                                    </span>
                                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.2 text-[9px] font-semibold text-slate-700 dark:text-slate-300">
                                      {formatTerm(pkg.termMonths, pkg.termDays)}
                                    </span>
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                                    <span className="font-medium">
                                      {pkg.maxListings} <span className="max-sm:hidden">product </span>listings
                                    </span>
                                    {services.length > 0 && (
                                      <>
                                        <span>·</span>
                                        <span>{services.length} services</span>
                                      </>
                                    )}
                                  </div>
                                  {pkg.description && pkg.description !== displayTitle && (
                                    <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-slate-500 sm:line-clamp-none dark:text-slate-400">
                                      {pkg.description}
                                    </p>
                                  )}
                                </div>

                                {/* Phones: price gets its own line under the title; sm+: beside it. */}
                                <div className="shrink-0 text-right max-sm:order-last max-sm:flex max-sm:basis-full max-sm:items-baseline max-sm:gap-1 max-sm:text-left">
                                  <span className="block text-sm font-bold text-[#005a36] max-sm:text-lg max-sm:leading-tight dark:text-emerald-400">
                                    {formatPackagePrice(pkg.price, pkg.currency)}
                                  </span>
                                  <span className="block text-[9px] text-slate-500 max-sm:text-[11px]">
                                    / {formatTerm(pkg.termMonths, pkg.termDays).toLowerCase()}
                                  </span>
                                </div>
                                <RadioMark checked={isSelected} />

                                <div className="w-full border-t border-slate-200/80 pt-2.5 max-sm:order-last dark:border-slate-800">
                                  {/* Phones skip this: listings show above and the market header names the coverage. */}
                                  <dl className="hidden grid-cols-2 gap-2 text-[10px] sm:grid">
                                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
                                      <dt className="text-slate-500">Product allowance</dt>
                                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">{pkg.maxListings} listings</dd>
                                    </div>
                                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
                                      <dt className="text-slate-500">Marketplace coverage</dt>
                                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">{pkg.marketplaces.map(formatMarketplaceLabel).join(", ")}</dd>
                                    </div>
                                  </dl>
                                  <div className="sm:mt-2.5">
                                    <p className="text-[11px] font-semibold text-slate-900 dark:text-white">Included services ({services.length})</p>
                                    {services.length > 0 ? (
                                      <ul className="mt-1.5 grid gap-x-3 gap-y-1 sm:grid-cols-2" aria-label={`${displayTitle} included services`}>
                                        {services.map((service, index) => (
                                          <li
                                            key={service}
                                            className={`${index >= MOBILE_SERVICE_PREVIEW ? "hidden sm:flex" : "flex"} items-start gap-1.5 text-[10px] leading-4 text-slate-600 dark:text-slate-300`}
                                          >
                                            <Check className="mt-0.5 h-3 w-3 shrink-0 stroke-[3] text-emerald-600" />
                                            <span>{formatServiceLabel(service)}</span>
                                          </li>
                                        ))}
                                        {hiddenOnPhone > 0 && (
                                          <li className="pl-[18px] text-[10px] font-semibold text-[#005a36] sm:hidden dark:text-emerald-400">
                                            +{hiddenOnPhone} more
                                          </li>
                                        )}
                                      </ul>
                                    ) : (
                                      <p className="mt-1 text-[10px] text-slate-500">No additional services are included.</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </PlanScroller>
                      )}

                      {/* Phones show a few services per card; the chosen plan's full list opens here. */}
                      {selectedPackage && (selectedPackage.services?.length ?? 0) > MOBILE_SERVICE_PREVIEW && (
                        <details className="group rounded-xl border border-slate-200/80 bg-white/90 sm:hidden dark:border-slate-800 dark:bg-slate-900/60">
                          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 px-3 text-[11px] font-semibold text-slate-800 [&::-webkit-details-marker]:hidden dark:text-slate-200">
                            <span className="min-w-0 truncate">
                              All {selectedPackage.services?.length} services in your selected plan
                            </span>
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden />
                          </summary>
                          <ul className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-slate-200/80 px-3 py-2.5 dark:border-slate-800">
                            {selectedPackage.services?.map((service) => (
                              <li key={service} className="flex items-start gap-1.5 text-[10px] leading-4 text-slate-600 dark:text-slate-300">
                                <Check className="mt-0.5 h-3 w-3 shrink-0 stroke-[3] text-emerald-600" />
                                <span>{formatServiceLabel(service)}</span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === "review" && (
          <div className="mb-3.5 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="space-y-3 p-3 sm:p-4">
              {trialMarkets.map((marketId) => {
                const market = SELLER_MARKET_STREAMS.find((candidate) => candidate.id === marketId);
                const rule = trialRuleForStream(marketId, trialSettings);
                return (
                  <div key={`trial-${marketId}`} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 sm:text-sm dark:text-white">{market?.title ?? "Marketplace"}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {TRIAL_CARD_TITLE}
                        {rule ? ` · ${trialCardSummary(rule)}` : null}
                      </p>
                    </div>
                    <p className="text-xs font-bold text-[#005a36] sm:text-sm dark:text-emerald-400">Free</p>
                  </div>
                );
              })}
              {cart.map((item) => {
                const market = SELLER_MARKET_STREAMS.find((candidate) => candidate.id === item.marketId);
                return (
                  <div key={item.marketId} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                        {item.marketId === "all_markets" ? (isEth ? "All Marketplaces" : "International B2B, Africa Regional, Global Market") : market?.title ?? "Marketplace"}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {item.name} · {formatTerm(item.termMonths ?? 1, item.termDays)}
                        {item.maxListings ? ` · ${item.maxListings} product listings` : ""}
                      </p>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#005a36] dark:text-emerald-400">
                      {formatPackagePrice(item.price ?? 0, item.currency ?? "ETB")}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-slate-200 bg-slate-50 px-3 sm:px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-bold text-slate-900 dark:text-white">Total</span>
                <div className="text-right">
                  {Object.keys(cartTotals).length === 0 && (
                    <span className="block text-base font-extrabold text-[#005a36] dark:text-emerald-400">Free</span>
                  )}
                  {Object.entries(cartTotals).map(([currency, total]) => (
                    <span key={currency} className="block text-base font-extrabold text-[#005a36] dark:text-emerald-400">
                      {formatPackagePrice(total, currency)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <p className="px-3 sm:px-4 py-2 text-[10px] text-slate-500">
              Official marketplace package pricing for TradeEthiopia seller subscriptions.
            </p>
          </div>
        )}

        {/* Sticky footer: the primary action stays reachable on short screens */}
        <div className="sticky bottom-0 -mx-4 border-t border-slate-100 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 sm:pb-5 dark:border-slate-800 dark:bg-[#0c182a]/95">
          {step === "markets" && (allAccessSelected || selectedMarkets.length > 0) && (
            <p className="mb-2 text-center text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
              {allAccessSelected ? `All Access · ${availableStreams.length} markets selected` : `${selectedMarkets.length} ${selectedMarkets.length === 1 ? "market" : "markets"} selected`}
            </p>
          )}
          {/* Phones: the plans stack per market, so keep the running total in sight. */}
          {step === "packages" && (
            <p className="mb-2 flex items-center justify-center gap-1.5 text-xs text-slate-500 sm:hidden dark:text-slate-400" aria-live="polite">
              <span>
                {allAccessSelected
                  ? "All Access"
                  : `${selectedMarkets.length} ${selectedMarkets.length === 1 ? "market" : "markets"}`}
              </span>
              <span aria-hidden>·</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                Total{" "}
                {Object.entries(cartTotals)
                  .map(([currency, total]) => formatPackagePrice(total, currency))
                  .join(" + ") || "Free"}
              </span>
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep(step === "review" ? "packages" : "markets")}
              className={`${step === "markets" ? "hidden" : "flex"} h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800`}
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleContinue}
              disabled={uncoveredMarkets.length === 0 || (step === "markets" && !allAccessSelected && selectedMarkets.length === 0)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#005a36] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#00472b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-[#0c182a] cursor-pointer"
            >
              <span>
                {step === "review"
                  ? hasPaidItems
                    ? isEth
                      ? "Proceed to Local Payment (Chapa)"
                      : "Proceed to Stripe Payment"
                    : "Continue to business details"
                  : "Continue"}
              </span>
              <ArrowRight className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
          {step === "review" && (
            <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
              {hasPaidItems
                ? isEth
                  ? "Next: pay locally via Chapa (Telebirr / CBE Birr / Cards), add business details, then open your seller dashboard."
                  : "Next: pay securely by card via Stripe, add business details, then open your seller dashboard."
                : "Next: add your business details, then open your seller dashboard."}
            </p>
          )}

          <div className="mt-3 flex flex-col items-center gap-1 sm:flex-row sm:justify-between">
            <a
              href={tradeOfficerWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded py-1 text-xs font-medium text-[#005a36] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] dark:text-emerald-400"
            >
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden />
              <span>Questions? Chat with a Trade Officer</span>
            </a>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
              <Shield className="h-3 w-3" aria-hidden />
              MOTRI Authorized · NBE Compliant
            </span>
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
}
