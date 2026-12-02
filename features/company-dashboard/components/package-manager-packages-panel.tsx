"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  FileText,
  Globe2,
  Landmark,
  Loader2,
  Lock,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { PackagePaymentStatus } from "@/components/package-payment-status";
import { useChapaCheckoutTab } from "@/components/chapa-checkout-tab";
import { RETURN_TO_PARAM, returnToLabel } from "@/lib/seller-return-to";
import {
  NETWORK_PAYMENT_ERROR,
  PaymentGuidanceDialog,
  paymentErrorFromResponse,
  type PaymentErrorDetails,
} from "@/components/payment-guidance-dialog";
import { marketplaces, termDaysLabel, type Marketplace, type PaymentChannel } from "@/lib/new-pkgcontroller/policy";
import { canStartCheckout } from "@/lib/payments/checkout-providers";
import { formatMarketplaceLabel, formatTerm, isAllAccessPackage, SELLER_PACKAGE_CART_KEY } from "@/lib/seller-package-cart";
import {
  getPackageMarketplacesForCountry,
  scopeAllAccessPlanForCountry,
  getPaymentGatewaysForCountry,
  SELLER_COUNTRY_STORAGE_KEY,
} from "@/lib/seller-country-markets";

const API = "/api/new-pkgcontroller";

interface CatalogPlan {
  id: string;
  slug: string;
  name: string;
  description: string;
  marketplaces: string[];
  price: string;
  currency: "ETB" | "USD";
  termMonths: number;
  termDays?: number;
  maxListings: number;
  services: string[];
  paymentChannel: PaymentChannel;
  /** What each gateway charges (Chapa in ETB, Stripe in USD); null for free plans. */
  checkoutAmounts?: { chapaEtb: number; chapaAvailable: boolean; stripeUsd: number } | null;
}

/** What buying a plan means for this company right now (lib/new-pkgcontroller/purchase-policy.ts). */
interface PurchaseQuote {
  planId: string;
  kind: "NEW" | "UPGRADE" | "RENEWAL";
  blocked: {
    code: "ALREADY_ACTIVE" | "NOT_AN_UPGRADE" | "RENEWAL_SCHEDULED" | "CREDIT_COVERS_PRICE" | "FREE_WITH_PAID_ACCESS";
    message: string;
    availableFrom?: string;
  } | null;
  replaces: Array<{ id: string; planName: string; endDate: string | null; creditEtb: number }>;
  creditEtb: number;
  startsAt: string | null;
  amounts: { chapaEtb: number; stripeUsd: number; chapaAvailable: boolean } | null;
}

/** An unpaid checkout or bank-transfer request (one per marketplace at most). */
interface OpenPayment {
  gateway: "CHAPA" | "ARIFPAY" | "STRIPE" | "MANUAL";
  id: string;
  planIds: string[];
  planNames: string[];
  amount: string;
  currency: string;
  createdAt: string;
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });

interface CompanySubscription {
  id: string;
  planId: string;
  planName: string;
  marketplaces: string[];
  effectiveStatus: string;
  paymentMethod: "MANUAL" | "STRIPE" | "CHAPA" | "ARIFPAY";
  paymentReference: string | null;
  endDate: string | null;
  price?: string | number;
  currency?: "ETB" | "USD" | string;
}

const money = (value: string, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(value));

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status}).`);
  return data as T;
}

/** Section key: Free, All Access (every marketplace), or the plan's marketplace. */
function sectionOf(plan: CatalogPlan) {
  if (plan.paymentChannel === "FREE") return "Free";
  if (marketplaces.every(m => plan.marketplaces.includes(m))) return "All Access";
  return plan.marketplaces.map(formatMarketplaceLabel).join(" + ");
}

type PayMethod = "arifpay" | "chapa" | "stripe";

/** One row in the checkout sheet's payment method list. */
interface PaymentOption {
  id: PayMethod;
  name: string;
  tag: string;
  amount: string;
  detail: string;
  cta: string;
  icon: LucideIcon;
  disabled: boolean;
}

interface MarketplaceTheme {
  borderSelected: string;
  bgHeaderSelected: string;
  bgDrawer: string;
  iconBgActive: string;
  textAccent: string;
  badge: string;
  cardBorder: string;
  cardSelectedRing: string;
  btnPrimary: string;
  arrowBtn: string;
  dotActive: string;
  accentPrice: string;
}

function getMarketplaceMeta(name: string): {
  icon: LucideIcon;
  subtitle: string;
  theme: MarketplaceTheme;
} {
  const lower = name.toLowerCase();
  if (lower.includes("africa")) {
    return {
      icon: Globe2,
      subtitle: "Trade across Africa",
      theme: {
        borderSelected: "border-amber-500 dark:border-amber-500",
        bgHeaderSelected: "bg-amber-50/70 dark:bg-amber-950/25",
        bgDrawer: "bg-amber-50/35 dark:bg-amber-950/15",
        iconBgActive: "bg-amber-600 text-white",
        textAccent: "text-amber-800 dark:text-amber-300",
        badge: "bg-amber-100 text-amber-950 border border-amber-300 dark:bg-amber-900/50 dark:text-amber-200 dark:border-amber-700",
        cardBorder: "border-amber-200/90 dark:border-amber-900/40",
        cardSelectedRing: "border-amber-500 ring-2 ring-amber-500/30",
        btnPrimary: "bg-amber-600 text-white hover:bg-amber-700",
        arrowBtn: "border-amber-300 bg-white text-amber-900 hover:bg-amber-100 dark:bg-slate-900 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950/50",
        dotActive: "bg-amber-600 dark:bg-amber-400",
        accentPrice: "text-amber-800 dark:text-amber-300",
      },
    };
  }
  if (lower.includes("global") || lower === "all access") {
    return {
      icon: Sparkles,
      subtitle: lower === "all access" ? "One package for your country’s eligible marketplaces" : "Worldwide global reach",
      theme: {
        borderSelected: "border-indigo-500 dark:border-indigo-500",
        bgHeaderSelected: "bg-indigo-50/70 dark:bg-indigo-950/25",
        bgDrawer: "bg-indigo-50/35 dark:bg-indigo-950/15",
        iconBgActive: "bg-indigo-600 text-white",
        textAccent: "text-indigo-800 dark:text-indigo-300",
        badge: "bg-indigo-100 text-indigo-950 border border-indigo-300 dark:bg-indigo-900/50 dark:text-indigo-200 dark:border-indigo-700",
        cardBorder: "border-indigo-200/90 dark:border-indigo-900/40",
        cardSelectedRing: "border-indigo-500 ring-2 ring-indigo-500/30",
        btnPrimary: "bg-indigo-600 text-white hover:bg-indigo-700",
        arrowBtn: "border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-100 dark:bg-slate-900 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/50",
        dotActive: "bg-indigo-600 dark:bg-indigo-400",
        accentPrice: "text-indigo-800 dark:text-indigo-300",
      },
    };
  }
  if (lower.includes("international")) {
    return {
      icon: Globe2,
      subtitle: "Cross-border B2B wholesale",
      theme: {
        borderSelected: "border-teal-500 dark:border-teal-500",
        bgHeaderSelected: "bg-teal-50/70 dark:bg-teal-950/25",
        bgDrawer: "bg-teal-50/35 dark:bg-teal-950/15",
        iconBgActive: "bg-teal-600 text-white",
        textAccent: "text-teal-800 dark:text-teal-300",
        badge: "bg-teal-100 text-teal-950 border border-teal-300 dark:bg-teal-900/50 dark:text-teal-200 dark:border-teal-700",
        cardBorder: "border-teal-200/90 dark:border-teal-900/40",
        cardSelectedRing: "border-teal-500 ring-2 ring-teal-500/30",
        btnPrimary: "bg-teal-600 text-white hover:bg-teal-700",
        arrowBtn: "border-teal-300 bg-white text-teal-900 hover:bg-teal-100 dark:bg-slate-900 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-950/50",
        dotActive: "bg-teal-600 dark:bg-teal-400",
        accentPrice: "text-teal-800 dark:text-teal-300",
      },
    };
  }
  if (lower.includes("b2b") || lower.includes("wholesale")) {
    return {
      icon: Building2,
      subtitle: "Domestic wholesale trade",
      theme: {
        borderSelected: "border-[#005a36] dark:border-emerald-500",
        bgHeaderSelected: "bg-emerald-50/70 dark:bg-emerald-950/25",
        bgDrawer: "bg-emerald-50/35 dark:bg-emerald-950/15",
        iconBgActive: "bg-[#005a36] text-white",
        textAccent: "text-[#005a36] dark:text-emerald-400",
        badge: "bg-emerald-100 text-emerald-950 border border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-700",
        cardBorder: "border-emerald-200/90 dark:border-emerald-900/40",
        cardSelectedRing: "border-[#005a36] ring-2 ring-[#005a36]/30 dark:border-emerald-500",
        btnPrimary: "bg-[#005a36] text-white hover:bg-[#00472b]",
        arrowBtn: "border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100 dark:bg-slate-900 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/50",
        dotActive: "bg-[#005a36] dark:bg-emerald-400",
        accentPrice: "text-[#005a36] dark:text-emerald-400",
      },
    };
  }
  if (lower.includes("shop") || lower.includes("retail") || lower.includes("local")) {
    return {
      icon: ShoppingBag,
      subtitle: "Domestic local marketplace",
      theme: {
        borderSelected: "border-purple-500 dark:border-purple-500",
        bgHeaderSelected: "bg-purple-50/70 dark:bg-purple-950/25",
        bgDrawer: "bg-purple-50/35 dark:bg-purple-950/15",
        iconBgActive: "bg-purple-600 text-white",
        textAccent: "text-purple-800 dark:text-purple-300",
        badge: "bg-purple-100 text-purple-950 border border-purple-300 dark:bg-purple-900/50 dark:text-purple-200 dark:border-purple-700",
        cardBorder: "border-purple-200/90 dark:border-purple-900/40",
        cardSelectedRing: "border-purple-500 ring-2 ring-purple-500/30",
        btnPrimary: "bg-purple-600 text-white hover:bg-purple-700",
        arrowBtn: "border-purple-300 bg-white text-purple-900 hover:bg-purple-100 dark:bg-slate-900 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-950/50",
        dotActive: "bg-purple-600 dark:bg-purple-400",
        accentPrice: "text-purple-800 dark:text-purple-300",
      },
    };
  }
  return {
    icon: Package,
    subtitle: "TradeEthiopia marketplace",
    theme: {
      borderSelected: "border-[#005a36] dark:border-emerald-500",
      bgHeaderSelected: "bg-emerald-50/70 dark:bg-emerald-950/25",
      bgDrawer: "bg-emerald-50/35 dark:bg-emerald-950/15",
      iconBgActive: "bg-[#005a36] text-white",
      textAccent: "text-[#005a36] dark:text-emerald-400",
      badge: "bg-emerald-100 text-emerald-950 border border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-700",
      cardBorder: "border-emerald-200/90 dark:border-emerald-900/40",
      cardSelectedRing: "border-[#005a36] ring-2 ring-[#005a36]/30 dark:border-emerald-500",
      btnPrimary: "bg-[#005a36] text-white hover:bg-[#00472b]",
      arrowBtn: "border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100 dark:bg-slate-900 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/50",
      dotActive: "bg-[#005a36] dark:bg-emerald-400",
      accentPrice: "text-[#005a36] dark:text-emerald-400",
    },
  };
}

/**
 * Seller-facing packages backed by the admin Package Manager catalog.
 * Local (ETB) packages are requested here, paid locally, and approved by an
 * admin in Package Manager. International (USD) packages go to Stripe Checkout
 * and activate automatically once the payment is confirmed.
 */
export function PackageManagerPackagesPanel({
  companyId,
  countryCode,
  returnTo = null,
  initialMarketplace = null,
  renewPlanId = null,
}: {
  companyId: string;
  countryCode?: string | null;
  /** Safe in-app page that sent the seller here; offered again after payment. */
  returnTo?: string | null;
  /** Marketplace the seller needs, opened straight away. */
  initialMarketplace?: Marketplace | null;
  /** Plan the seller is renewing (`?renew=`): its checkout opens straight away. */
  renewPlanId?: string | null;
}) {
  const [plans, setPlans] = useState<CatalogPlan[]>([]);
  const [subscriptions, setSubscriptions] = useState<CompanySubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [selectedMarket, setSelectedMarket] = useState<string | null>(
    initialMarketplace ? formatMarketplaceLabel(initialMarketplace) : null,
  );
  // After payment, go back to the page that sent the seller here, or post a product.
  const continueHref = returnTo ?? `/mydashboard/seller/post-product?companyId=${encodeURIComponent(companyId)}`;
  const continueLabel = returnTo ? returnToLabel(returnTo) : "Post a product";
  /** Packages page to come back to from checkout, keeping where the seller came from. */
  const checkoutReturnPath = () => {
    const search = new URLSearchParams({ companyId });
    if (returnTo) search.set(RETURN_TO_PARAM, returnTo);
    return `${window.location.pathname}?${search.toString()}`;
  };
  const [paymentModalTarget, setPaymentModalTarget] = useState<{
    planId: string;
    planName: string;
    price?: string | number;
    currency?: string;
    /** Marketplace section the seller bought from; sets the checkout colours. */
    marketplace?: string;
    /** Opened from "Renew package": the same plan the seller had. */
    renewal?: boolean;
  } | null>(null);
  /** Payment method picked in the checkout sheet, for the plan it was picked for. */
  const [paymentMethod, setPaymentMethod] = useState<{ planId: string; method: PayMethod } | null>(null);
  const [busyProvider, setBusyProvider] = useState<"stripe" | "chapa" | "arifpay" | null>(null);
  const [paymentGuidance, setPaymentGuidance] = useState<{
    error: PaymentErrorDetails;
    planId: string;
    provider: "chapa" | "arifpay";
  } | null>(null);
  const chapaTab = useChapaCheckoutTab();
  const [quotes, setQuotes] = useState<Record<string, PurchaseQuote>>({});
  const [openPayments, setOpenPayments] = useState<OpenPayment[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  /** Upgrade/renewal rules and open payments for every plan, from the server. */
  const loadQuotes = useCallback(async () => {
    const data = await readJson<{ quotes: Record<string, PurchaseQuote>; openPayments: OpenPayment[] }>(
      await fetch(`${API}/quotes?companyId=${encodeURIComponent(companyId)}`, { cache: "no-store" }),
    );
    setQuotes(data.quotes);
    setOpenPayments(data.openPayments);
  }, [companyId]);

  const loadSubscriptions = useCallback(async () => {
    const data = await readJson<{ subscriptions: CompanySubscription[] }>(
      await fetch(`${API}/subscriptions?companyId=${encodeURIComponent(companyId)}&limit=100`, { cache: "no-store" }),
    );
    setSubscriptions(data.subscriptions);
    return data.subscriptions;
  }, [companyId]);

  /**
   * Subscriptions plus quotes and open payments. Quotes re-check open card and
   * Chapa payments with the providers, so they load on page load, focus and
   * after an action, not on every background poll.
   */
  const refreshAll = useCallback(async () => {
    const [rows] = await Promise.all([loadSubscriptions(), loadQuotes().catch(() => undefined)]);
    return rows;
  }, [loadSubscriptions, loadQuotes]);

  const cancelOpenPayment = async (payment: OpenPayment) => {
    setCancellingId(payment.id);
    try {
      await readJson(
        await fetch(`${API}/open-payments/cancel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ companyId, gateway: payment.gateway, id: payment.id }),
        }),
      );
      toast({
        title: payment.gateway === "MANUAL" ? "Bank-transfer request withdrawn" : "Payment cancelled",
        description: "You can now choose a package and pay again.",
      });
      await refreshAll();
    } catch (err) {
      toast({
        title: "Couldn't cancel this payment",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setCancellingId(null);
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catalog] = await Promise.all([
        readJson<{ packages: CatalogPlan[] }>(await fetch(API, { cache: "no-store" })),
        refreshAll(),
      ]);
      setPlans(catalog.packages);
      setError(null);
      return catalog.packages;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load packages.");
    } finally {
      setLoading(false);
    }
  }, [refreshAll]);

  const checkActivation = useCallback(
    async ({ subscriptionId }: { subscriptionId: string | null }) => {
      const ids = (subscriptionId ?? "").split(",").filter(Boolean);
      const rows = await loadSubscriptions();
      return ids.length > 0 && ids.every(id => rows.some(s => s.id === id && s.effectiveStatus === "ACTIVE"));
    },
    [loadSubscriptions],
  );

  /**
   * Packages picked in the Become-seller journey before the company existed.
   * Free selections go to approval. Paid selections return to the online
   * payment picker; they are never turned into manual bank-transfer requests.
   */
  const submitSavedCart = useCallback(async (catalog: CatalogPlan[]) => {
    let saved: { planId: string }[] = [];
    try {
      saved = JSON.parse(localStorage.getItem(SELLER_PACKAGE_CART_KEY) ?? "[]");
    } catch {
      return;
    }
    if (!Array.isArray(saved) || saved.length === 0) return;
    localStorage.removeItem(SELLER_PACKAGE_CART_KEY);

    const chosen = saved.map(item => catalog.find(plan => plan.id === item.planId));
    if (chosen.some(plan => !plan)) {
      toast({
        title: "Some selected packages are no longer available",
        description: "Please choose your packages again below.",
        variant: "destructive",
      });
      return;
    }
    const plansInCart = chosen as CatalogPlan[];
    const free = plansInCart.filter(plan => plan.paymentChannel === "FREE");
    const paid = plansInCart.filter(plan => plan.paymentChannel !== "FREE");

    try {
      if (free.length) {
        await readJson(
          await fetch(`${API}/requests`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              companyId,
              requestKey: crypto.randomUUID(),
              marketplaces: [...new Set(free.flatMap(plan => plan.marketplaces))],
              planIds: free.map(plan => plan.id),
            }),
          }),
        );
        toast({
          title: "Free package request sent",
          description: "An admin will review and activate your free package.",
        });
        await refreshAll();
      }
      if (paid.length === 1) {
        const plan = paid[0];
        setPaymentModalTarget({ planId: plan.id, planName: plan.name, price: plan.price, currency: plan.currency });
      } else if (paid.length > 1) {
        toast({
          title: "Choose a payment method for each package",
          description: "Your packages are ready below. Pay for each one using Chapa or an available international card.",
        });
      }
    } catch (err) {
      toast({
        title: "Couldn't submit your selected packages",
        description: err instanceof Error ? err.message : "Please choose them again below.",
        variant: "destructive",
      });
    }
  }, [companyId, refreshAll]);

  /**
   * "Renew package" from My Listings: open that plan's marketplace with its
   * packages listed; the seller confirms the renewal (or picks another) there.
   */
  const openRenewal = useCallback((catalog: CatalogPlan[]) => {
    if (!renewPlanId) return;
    // Once only: a refresh or the way back from checkout must not reopen it.
    const url = new URL(window.location.href);
    url.searchParams.delete("renew");
    window.history.replaceState(null, "", url.toString());
    const plan = catalog.find(item => item.id === renewPlanId);
    if (!plan || plan.paymentChannel === "FREE") {
      toast({ title: "Your previous package is no longer offered", description: "Please choose a package below." });
      return;
    }
    const market = initialMarketplace && plan.marketplaces.includes(initialMarketplace) ? initialMarketplace : plan.marketplaces[0];
    if (sectionOf(plan) === "All Access") setSelectedMarket("All Access");
    else if (market) setSelectedMarket(formatMarketplaceLabel(market));
  }, [renewPlanId, initialMarketplace]);

  useEffect(() => {
    fetchData().then(catalog => {
      if (!catalog) return;
      void submitSavedCart(catalog);
      openRenewal(catalog);
    });
    // The saved cart is removed on first read and the renew param once used, so later reruns are no-ops.
  }, [fetchData, submitSavedCart, openRenewal]);

  // Local approval happens in another workspace. Keep the seller's status fresh.
  useEffect(() => {
    // Returning to the tab (e.g. from a payment page) re-checks payments;
    // the 15-second poll only re-reads subscription status.
    const onFocus = () => { void refreshAll().catch(() => undefined); };
    const poll = () => { void loadSubscriptions().catch(() => undefined); };
    window.addEventListener("focus", onFocus);
    const timer = window.setInterval(poll, 15000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(timer);
    };
  }, [loadSubscriptions, refreshAll]);

  const live = subscriptions.filter(s => s.effectiveStatus === "ACTIVE" || s.effectiveStatus === "PENDING");

  /**
   * The paid package the seller had before it expired, so they don't have to
   * remember it: the `?renew=` plan, else the newest expired one in the
   * marketplace they came for (or any marketplace). Skipped where access is live.
   */
  const liveMarkets = new Set(live.flatMap(s => s.marketplaces));
  const expiredRows = subscriptions.filter(
    s => s.effectiveStatus === "EXPIRED" && Number(s.price ?? 0) > 0 && !s.marketplaces.some(m => liveMarkets.has(m)),
  );
  const previousRow =
    (renewPlanId ? expiredRows.find(s => s.planId === renewPlanId) : undefined) ??
    (initialMarketplace ? expiredRows.find(s => s.marketplaces.includes(initialMarketplace)) : expiredRows[0]);
  const previousPlan = previousRow
    ? plans.find(plan => plan.id === previousRow.planId && plan.paymentChannel !== "FREE") ?? null
    : null;
  const previousMarket = previousPlan
    ? formatMarketplaceLabel(
        initialMarketplace && previousPlan.marketplaces.includes(initialMarketplace) ? initialMarketplace : previousPlan.marketplaces[0],
      )
    : null;
  const previousBlocked = previousPlan ? quotes[previousPlan.id]?.blocked ?? null : null;
  const renewPrevious = () => {
    if (!previousPlan) return;
    setPaymentModalTarget({
      planId: previousPlan.id,
      planName: previousPlan.name,
      price: previousPlan.price,
      currency: previousPlan.currency,
      marketplace: previousMarket ?? undefined,
      renewal: true,
    });
  };

  const sellerCountry =
    countryCode ||
    (typeof window !== "undefined" ? localStorage.getItem(SELLER_COUNTRY_STORAGE_KEY) : null);
  // Ethiopia pays with Chapa or card; every other country by card only.
  const chapaAllowed = getPaymentGatewaysForCountry(sellerCountry).includes("CHAPA");
  const arifpayAllowed =
    canStartCheckout("ARIFPAY") &&
    process.env.NEXT_PUBLIC_ARIFPAY_ENABLED === "true" &&
    getPaymentGatewaysForCountry(sellerCountry).includes("ARIFPAY");

  const sections = useMemo(() => {
    // Country-based marketplace separation:
    // - Ethiopia: every marketplace
    // - Any other country: only the 3 cross-border marketplaces (Africa Regional, Global Market, International B2B)
    const allowedMarketplaces = getPackageMarketplacesForCountry(sellerCountry) as Marketplace[];

    const result: Array<{ name: string; plans: CatalogPlan[] }> = [];

    for (const m of allowedMarketplaces) {
      const label = formatMarketplaceLabel(m);
      const matchingPlans = plans.filter(
        (p) =>
          p.paymentChannel !== "FREE" &&
          p.marketplaces.includes(m) &&
          // A package spanning a marketplace this country can't buy is hidden entirely.
          p.marketplaces.every(pm => (allowedMarketplaces as string[]).includes(pm)) &&
          !isAllAccessPackage(p)
      );
      if (matchingPlans.length > 0) {
        result.push({
          name: label,
          plans: matchingPlans.sort(
            (a, b) => a.termMonths - b.termMonths || Number(a.price) - Number(b.price)
          ),
        });
      }
    }

    const allAccessPlans = plans.filter(plan =>
      plan.paymentChannel !== "FREE" &&
      isAllAccessPackage(plan),
    ).map(plan => scopeAllAccessPlanForCountry(plan, sellerCountry))
      .filter(plan => plan.marketplaces.every(market => (allowedMarketplaces as string[]).includes(market)));
    if (allAccessPlans.length > 0) result.push({
      name: "All Access",
      plans: allAccessPlans.sort((a, b) => a.termMonths - b.termMonths || Number(a.price) - Number(b.price)),
    });
    return result;
  }, [plans, sellerCountry]);

  const requestApproval = async (plan: CatalogPlan) => {
    setBusyId(plan.id);
    try {
      await readJson(
        await fetch(`${API}/requests`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            companyId,
            requestKey: crypto.randomUUID(),
            marketplaces: plan.marketplaces,
            planIds: [plan.id],
          }),
        }),
      );
      toast({
        title: "Request sent to TradeEthiopia",
        description:
          plan.paymentChannel === "FREE"
            ? "An admin will activate your free package shortly."
            : "Complete your local payment. An admin confirms it in Package Manager and activates your package.",
      });
      await refreshAll();
    } catch (err) {
      toast({
        title: "Couldn't send request",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  async function startCardCheckout(selected: Array<{ id: string }>) {
    const returnTo = checkoutReturnPath();
    const data = await readJson<{ url: string | null }>(
      await fetch(`${API}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, planIds: selected.map(plan => plan.id), returnTo }),
      }),
    );
    if (!data.url) throw new Error("Stripe checkout could not be initialized.");
    window.location.href = data.url;
  }

  const handleStripePayment = async (planId: string) => {
    setBusyId(planId);
    setBusyProvider("stripe");
    try {
      await startCardCheckout([{ id: planId }]);
    } catch (err) {
      toast({
        title: "Couldn't start card payment",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
      setBusyId(null);
      setBusyProvider(null);
    }
  };

  const handleChapaPayment = async (planId: string) => {
    setBusyId(planId);
    setBusyProvider("chapa");
    try {
      const returnTo = checkoutReturnPath();
      const res = await fetch("/api/payments/chapa/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, packageId: planId, returnTo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.checkoutUrl) {
        setPaymentGuidance({ error: paymentErrorFromResponse(data, "Chapa checkout could not be initialized."), planId, provider: "chapa" });
        setPaymentModalTarget(null);
        return;
      }
      setPaymentModalTarget(null);
      chapaTab.launch(data);
    } catch {
      setPaymentGuidance({ error: NETWORK_PAYMENT_ERROR, planId, provider: "chapa" });
      setPaymentModalTarget(null);
    } finally {
      setBusyId(null);
      setBusyProvider(null);
    }
  };

  const handleArifpayPayment = async (planId: string) => {
    setBusyId(planId);
    setBusyProvider("arifpay");
    try {
      const returnTo = checkoutReturnPath();
      const res = await fetch("/api/payments/arifpay/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, packageId: planId, returnTo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.checkoutUrl !== "string") {
        setPaymentGuidance({ error: paymentErrorFromResponse(data, "ArifPay checkout could not be initialized."), planId, provider: "arifpay" });
        setPaymentModalTarget(null);
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setPaymentGuidance({ error: NETWORK_PAYMENT_ERROR, planId, provider: "arifpay" });
      setPaymentModalTarget(null);
      setBusyId(null);
      setBusyProvider(null);
    }
  };

  const targetQuote = paymentModalTarget ? quotes[paymentModalTarget.planId] : undefined;
  const targetAmounts = targetQuote?.amounts ?? plans.find(plan => plan.id === paymentModalTarget?.planId)?.checkoutAmounts ?? null;
  const targetPlan = paymentModalTarget ? plans.find(plan => plan.id === paymentModalTarget.planId) : undefined;
  const targetMarketplace =
    paymentModalTarget?.marketplace ?? (targetPlan?.marketplaces[0] ? formatMarketplaceLabel(targetPlan.marketplaces[0]) : "");
  const targetMeta = getMarketplaceMeta(targetMarketplace);
  const basePrice = paymentModalTarget
    ? money(String(paymentModalTarget.price ?? 0), paymentModalTarget.currency ?? "ETB")
    : "";
  const etbDue = targetAmounts ? money(String(targetAmounts.chapaEtb), "ETB") : basePrice;
  // What each gateway allowed for this country charges, in its own currency.
  const paymentOptions: PaymentOption[] = [];
  if (arifpayAllowed) {
    paymentOptions.push({
      id: "arifpay", name: "ArifPay", tag: "Pay in ETB", amount: etbDue, icon: WalletCards,
      detail: "Pay in birr on ArifPay's secure checkout.",
      cta: `Pay ${etbDue} with ArifPay`, disabled: false,
    });
  }
  if (chapaAllowed) {
    const overLimit = targetAmounts?.chapaAvailable === false;
    paymentOptions.push({
      id: "chapa", name: "Chapa", tag: "Pay in ETB", amount: etbDue, icon: Smartphone,
      detail: overLimit
        ? "Above Chapa's 9,999,999.99 ETB limit. Pay by card, or contact sales for a bank-transfer invoice."
        : "Telebirr, CBE Birr, M‑Pesa and Ethiopian bank cards.", // non-breaking hyphen (U+2011): "M-Pesa" never splits across lines
      cta: `Pay ${etbDue} with Chapa`, disabled: overLimit,
    });
  }
  {
    const usdDue = targetAmounts ? money(String(targetAmounts.stripeUsd), "USD") : basePrice;
    paymentOptions.push({
      id: "stripe", name: "Card", tag: "Pay in USD", amount: usdDue, icon: CreditCard,
      detail: "Visa, Mastercard and American Express, via Stripe.",
      cta: `Pay ${usdDue} by card`, disabled: false,
    });
  }
  const chosenMethod = paymentMethod?.planId === paymentModalTarget?.planId ? paymentMethod?.method : undefined;
  const selectedOption =
    paymentOptions.find(option => option.id === chosenMethod && !option.disabled) ??
    paymentOptions.find(option => !option.disabled);
  const startPayment = (method: PayMethod, planId: string) =>
    method === "arifpay"
      ? handleArifpayPayment(planId)
      : method === "chapa"
        ? handleChapaPayment(planId)
        : handleStripePayment(planId);
  const closePaymentSheet = () => {
    if (!busyProvider) setPaymentModalTarget(null);
  };

  useEffect(() => {
    if (!paymentModalTarget) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [paymentModalTarget]);

  const visibleSections = filter === "all" ? sections : sections.filter(section => section.name === filter);
  // Kept mounted in the same place while data reloads: activation refetches the
  // catalog, and remounting would drop the "package is active" confirmation
  // (its payment params are already gone from the URL by then).
  const paymentStatus = (
    <PackagePaymentStatus
      onActivated={fetchData}
      checkActivation={checkActivation}
      continueHref={continueHref}
      continueLabel={`Continue to ${continueLabel}`}
    />
  );

  // Only the first load shows the skeleton; later refreshes keep the page in place.
  if (loading && plans.length === 0) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 sm:space-y-8">
        {paymentStatus}
        <PanelSkeleton />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 sm:space-y-8">
      {paymentStatus}

      <header>
        {returnTo && (
          <a
            href={returnTo}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden /> Back to {returnToLabel(returnTo)}
          </a>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-[1.75rem]">
          Packages
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Pick a marketplace to compare its packages, or manage the ones you already hold.
        </p>
      </header>

      {openPayments.length > 0 && (
        <section aria-labelledby="open-payments" className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
          <h2 id="open-payments" className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
            <Clock className="h-4 w-4" aria-hidden /> Payment in progress
          </h2>
          <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-200/80">
            Finish or cancel it before choosing another package for the same marketplace. You are never charged twice.
          </p>
          <ul className="mt-3 space-y-2">
            {openPayments.map(payment => (
              <li key={`${payment.gateway}:${payment.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3 dark:bg-slate-900">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{payment.planNames.join(", ")}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {payment.gateway === "ARIFPAY" ? "ArifPay (ETB)" : payment.gateway === "CHAPA" ? "Chapa (ETB)" : payment.gateway === "STRIPE" ? "Card (USD)" : "Bank transfer"}
                    {" · "}
                    {money(payment.amount, payment.currency)}
                    {" · started "}
                    {shortDate(payment.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {payment.gateway === "MANUAL" ? (
                    <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                      <a href={`/packages/proforma/${encodeURIComponent(payment.id)}`} target="_blank" rel="noopener noreferrer">
                        <FileText className="h-3.5 w-3.5" aria-hidden /> Invoice
                      </a>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={busyProvider !== null || cancellingId !== null}
                      onClick={() =>
                        payment.gateway === "ARIFPAY"
                          ? void handleArifpayPayment(payment.planIds[0])
                          : payment.gateway === "CHAPA"
                            ? void handleChapaPayment(payment.planIds[0])
                            : void handleStripePayment(payment.planIds[0])
                      }
                      className="h-8 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden /> Continue payment
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={cancellingId !== null || busyProvider !== null}
                    onClick={() => void cancelOpenPayment(payment)}
                    className="h-8 text-xs text-slate-600 dark:text-slate-300"
                  >
                    {cancellingId === payment.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                    {payment.gateway === "MANUAL" ? "Withdraw request" : "Cancel payment"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={() => void fetchData()} className="shrink-0 font-medium">Retry</Button>
        </div>
      )}

      {live.length > 0 && (
        <section aria-labelledby="your-packages" className="space-y-2">
          <h2 id="your-packages" className="text-xs font-medium uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
            Your packages
          </h2>
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
            {live.map(s => {
              const pending = s.effectiveStatus === "PENDING";
              const isPendingStripe = pending && s.paymentMethod === "STRIPE" && !s.paymentReference;
              const isPendingManual = pending && s.paymentMethod === "MANUAL";
              return (
                <li key={s.id} className="flex items-start gap-2.5 px-3 py-2.5 sm:px-4 sm:py-3">
                  {pending
                    ? <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
                    : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{s.planName}</p>
                      <StatusPill pending={pending} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{s.marketplaces.map(formatMarketplaceLabel).join(" · ")}</p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {!pending
                        ? s.endDate ? `Active until ${new Date(s.endDate).toLocaleDateString(undefined, { dateStyle: "medium" })}` : "Active, no end date"
                        : s.paymentMethod === "STRIPE"
                          ? s.paymentReference
                            ? "Card payment received. Our team is finishing activation."
                            : "Waiting for your card payment to complete."
                          : s.paymentMethod === "CHAPA"
                            ? "Chapa received the payment. We are confirming your package activation."
                            : "This earlier manual request is waiting for staff review."}
                    </p>

                    {isPendingStripe && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            setPaymentModalTarget({
                              planId: s.planId,
                              planName: s.planName,
                              price: s.price,
                              currency: s.currency,
                            })
                          }
                          disabled={busyId !== null || busyProvider !== null}
                          className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs h-8 px-3 rounded-lg shadow-xs transition-all active:scale-[0.98]"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Proceed to Payment
                        </Button>
                      </div>
                    )}

                    {!isPendingStripe && isPendingManual && (
                      <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                        This earlier request is awaiting staff review. New paid purchases are completed securely through Chapa or Stripe.
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {previousPlan && (
        <section
          aria-labelledby="renew-previous-heading"
          className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white p-4 shadow-sm dark:border-emerald-500/25 dark:from-emerald-500/10 dark:via-slate-950 dark:to-slate-950 sm:p-5"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Welcome back</p>
          <h2 id="renew-previous-heading" className="mt-0.5 text-base font-semibold tracking-tight text-slate-900 dark:text-white sm:text-lg">
            Renew your previous package
          </h2>
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-100 bg-white p-3 dark:border-white/10 dark:bg-slate-900">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <RefreshCw className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{previousPlan.name}</p>
              <p className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                {previousMarket} · {packageLength(previousPlan.termMonths, previousPlan.termDays ?? 0)} · {postingLimit(previousPlan.maxListings)}
              </p>
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
              {money(previousPlan.price, previousPlan.currency)}
            </p>
          </div>
          {previousBlocked ? (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{previousBlocked.message}</p>
          ) : null}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <Button
              type="button"
              onClick={renewPrevious}
              disabled={Boolean(previousBlocked) || busyId !== null}
              className="h-11 gap-2 bg-emerald-600 font-semibold text-white hover:bg-emerald-700 sm:h-10"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
              Renew &amp; pay {money(previousPlan.price, previousPlan.currency)}
            </Button>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 sm:text-left">
              Or choose a different package or marketplace below.
            </p>
          </div>
        </section>
      )}

      {sections.length > 0 && (
        <section aria-labelledby="marketplace-options-heading" className="space-y-3.5 sm:space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="marketplace-options-heading" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              Choose a Marketplace
            </h2>
            {selectedMarket && (
              <button
                type="button"
                onClick={() => setSelectedMarket(null)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            )}
          </div>

          {/* Marketplace Options: Each marketplace contains its packages directly beneath it when selected */}
          <div className="space-y-3.5 sm:space-y-4">
            {sections.map((section) => {
              const isSelected = selectedMarket === section.name;
              const meta = getMarketplaceMeta(section.name);
              const theme = meta.theme;
              const Icon = meta.icon;
              const currency = section.plans[0]?.currency ?? "USD";
              const minPrice = section.plans.reduce((min, p) => Math.min(min, Number(p.price)), Infinity);
              const isFree = section.plans.some((p) => p.paymentChannel === "FREE");

              return (
                <div
                  key={section.name}
                  className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                    isSelected
                      ? `${theme.borderSelected} ${theme.bgHeaderSelected}`
                      : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20"
                  }`}
                >
                  {/* Marketplace Card Header Button */}
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-expanded={isSelected}
                    onClick={() => setSelectedMarket(isSelected ? null : section.name)}
                    className="w-full p-4 sm:p-5 text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            isSelected
                              ? theme.iconBgActive
                              : "bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-200"
                          }`}
                        >
                          <Icon className="h-6 w-6" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-slate-900 dark:text-white sm:text-lg">
                            {section.name}
                          </h3>
                          <p className="mt-0.5 truncate text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            {meta.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:flex flex-col items-end text-right">
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {section.plans.length} {section.plans.length === 1 ? "plan" : "plans"}
                          </span>
                          <span className={`text-sm font-semibold tabular-nums ${theme.accentPrice}`}>
                            {isFree ? "Free tier available" : `From ${money(String(minPrice), currency)}`}
                          </span>
                        </div>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? `${theme.borderSelected} ${theme.iconBgActive}`
                              : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900 text-slate-600"
                          }`}
                        >
                          {isSelected ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex sm:hidden items-center justify-between border-t border-slate-200/60 pt-2.5 text-xs dark:border-white/5">
                      <span className="text-slate-500 dark:text-slate-400">
                        {section.plans.length} {section.plans.length === 1 ? "plan" : "plans"}
                      </span>
                      <span className={`font-semibold tabular-nums ${theme.accentPrice}`}>
                        {isFree ? "Free tier available" : `From ${money(String(minPrice), currency)}`}
                      </span>
                    </div>
                  </button>

                  {/* Packages appear DIRECTLY beneath the selected marketplace, with simple color connection */}
                  {isSelected && (
                    <div className={`border-t border-slate-200/80 dark:border-white/10 ${theme.bgDrawer} px-3 py-4 sm:p-5`}>
                      <HorizontalPackageSlider
                        section={section}
                        theme={theme}
                        live={live}
                        busyId={busyId}
                        quotes={quotes}
                        previousPlanId={previousPlan?.id ?? null}
                        onSelectPlan={(plan) =>
                          setPaymentModalTarget({
                            planId: plan.id,
                            planName: plan.name,
                            price: plan.price,
                            currency: plan.currency,
                            marketplace: section.name,
                            renewal: plan.id === previousPlan?.id,
                          })
                        }
                        onRequestApproval={requestApproval}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!error && plans.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 p-12 text-center dark:border-white/10">
          <Tag className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No packages are available yet</p>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Check back soon or contact TradeEthiopia sales.</p>
        </div>
      )}

      {paymentModalTarget && typeof document !== "undefined" && createPortal((
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
          onKeyDown={event => {
            if (event.key === "Escape") closePaymentSheet();
          }}
          onClick={event => {
            if (event.target === event.currentTarget) closePaymentSheet();
          }}
          // left-0 + w-screen (100vw), not inset-x-0: when anything on the page is
          // wider than a phone, mobile Chrome widens the area fixed elements fill,
          // and an inset-0 sheet would run off the right edge. 100vw stays the
          // screen width.
          className="fixed inset-y-0 left-0 z-50 flex w-screen max-w-[100vw] items-end justify-center overflow-hidden bg-black/60 backdrop-blur-xs animate-in fade-in sm:items-center sm:p-4"
        >
          {/* Phones: bottom sheet the width of the screen; sm+: centred card. */}
          <div className="relative flex max-h-[92dvh] w-full min-w-0 max-w-full flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl animate-in slide-in-from-bottom-4 dark:bg-slate-900 sm:max-h-[min(90dvh,46rem)] sm:max-w-md sm:rounded-2xl sm:border sm:border-slate-200 sm:dark:border-white/10">
            <div className="flex justify-center pt-2 sm:hidden" aria-hidden>
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="flex min-w-0 items-center justify-between gap-3 px-4 pb-3 pt-2 sm:px-6 sm:pt-5">
              <div className="min-w-0">
                <h3 id="payment-modal-title" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  {paymentModalTarget.renewal ? "Renew package" : "Checkout"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {paymentModalTarget.renewal ? "Same package, new term. Choose how to pay." : "Review your package and choose how to pay."}
                </p>
              </div>
              <button
                type="button"
                onClick={closePaymentSheet}
                disabled={busyProvider !== null}
                className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-slate-200"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6 sm:pb-5">
              {/* Order summary, in the colours of the marketplace the package is for */}
              <section
                aria-label="Order summary"
                className={`min-w-0 rounded-2xl border p-3.5 sm:p-4 ${targetMeta.theme.cardBorder} ${targetMeta.theme.bgDrawer}`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${targetMeta.theme.iconBgActive}`}>
                    <targetMeta.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                      {paymentModalTarget.planName}
                    </p>
                    {targetMarketplace && (
                      <p className={`mt-0.5 text-xs font-medium ${targetMeta.theme.textAccent}`}>{targetMarketplace}</p>
                    )}
                  </div>
                </div>

                {targetPlan && (
                  <dl className="mt-3 grid grid-cols-2 gap-2">
                    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-white/80 px-2.5 py-2 dark:bg-slate-900/60">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                      <dt className="sr-only">Package length</dt>
                      <dd className="min-w-0 text-xs font-medium leading-tight text-slate-700 dark:text-slate-300">
                        {packageLength(targetPlan.termMonths, targetPlan.termDays ?? 0)}
                      </dd>
                    </div>
                    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-white/80 px-2.5 py-2 dark:bg-slate-900/60">
                      <Package className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                      <dt className="sr-only">Product posting</dt>
                      <dd className="min-w-0 text-xs font-medium leading-tight text-slate-700 dark:text-slate-300">
                        {targetPlan.maxListings.toLocaleString("en-US")} product {targetPlan.maxListings === 1 ? "post" : "posts"}
                      </dd>
                    </div>
                  </dl>
                )}

                <div className="mt-3 flex min-w-0 items-end justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Total due</p>
                    {selectedOption && selectedOption.amount !== basePrice && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Package price {basePrice}</p>
                    )}
                  </div>
                  <p className="shrink-0 text-xl font-semibold leading-none tracking-tight tabular-nums text-slate-900 dark:text-white" aria-live="polite">
                    {selectedOption?.amount ?? basePrice}
                  </p>
                </div>
              </section>

              {targetQuote?.kind === "UPGRADE" && targetQuote.replaces.length > 0 && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                  <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  <div className="min-w-0">
                    <p className="font-semibold">Upgrade from {targetQuote.replaces.map(r => r.planName).join(", ")}</p>
                    <p className="mt-0.5">
                      {money(String(targetQuote.creditEtb), "ETB")} credit for unused time is already taken off the total.
                      Your current package ends when this payment is confirmed.
                    </p>
                  </div>
                </div>
              )}
              {targetQuote?.kind === "RENEWAL" && targetQuote.startsAt && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
                  <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  <div className="min-w-0">
                    <p className="font-semibold">Renewal</p>
                    <p className="mt-0.5">Your new term starts on {shortDate(targetQuote.startsAt)}, when the current one ends. No days are lost.</p>
                  </div>
                </div>
              )}

              <p id="payment-method-label" className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Payment method
              </p>
              <div
                role="radiogroup"
                aria-labelledby="payment-method-label"
                className="space-y-2"
                onKeyDown={event => {
                  const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
                  if (!forward && event.key !== "ArrowUp" && event.key !== "ArrowLeft") return;
                  event.preventDefault();
                  const enabled = paymentOptions.filter(option => !option.disabled);
                  const index = enabled.findIndex(option => option.id === selectedOption?.id);
                  const next = enabled[(index + (forward ? 1 : enabled.length - 1)) % enabled.length];
                  if (!next) return;
                  setPaymentMethod({ planId: paymentModalTarget.planId, method: next.id });
                  event.currentTarget.querySelector<HTMLElement>(`[data-method="${next.id}"]`)?.focus();
                }}
              >
                {paymentOptions.map(option => {
                  const selected = option.id === selectedOption?.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      data-method={option.id}
                      aria-checked={selected}
                      aria-label={`${option.name}, ${option.tag}, ${option.amount}`}
                      tabIndex={selected ? 0 : -1}
                      autoFocus={selected}
                      disabled={option.disabled || busyProvider !== null}
                      onClick={() => setPaymentMethod({ planId: paymentModalTarget.planId, method: option.id })}
                      className={`flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed dark:focus-visible:ring-offset-slate-900 ${
                        option.disabled
                          ? "border-slate-200 bg-slate-50 opacity-70 dark:border-white/10 dark:bg-white/[0.03]"
                          : selected
                            ? `bg-white dark:bg-slate-900 ${targetMeta.theme.cardSelectedRing}`
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
                        <option.icon className="h-4.5 w-4.5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">{option.name}</span>
                          <span className="rounded-full bg-slate-100 px-1.5 py-px text-[10px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                            {option.tag}
                          </span>
                        </span>
                        <span className="mt-0.5 block break-words text-xs leading-snug text-slate-500 dark:text-slate-400">
                          {option.detail}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {option.amount}
                      </span>
                      <span
                        aria-hidden
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          selected ? targetMeta.theme.borderSelected : "border-slate-300 dark:border-slate-600"
                        }`}
                      >
                        {selected && <span className={`h-2.5 w-2.5 rounded-full ${targetMeta.theme.dotActive}`} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                <span>
                  You finish paying on {selectedOption?.id === "stripe" ? "Stripe" : selectedOption?.name ?? "the provider"}&apos;s secure page.
                  Your package activates once the payment is confirmed.
                </span>
              </p>
            </div>

            <div className="flex shrink-0 gap-2 border-t border-slate-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 dark:border-white/10 dark:bg-slate-900 sm:px-6 sm:pb-4">
              <Button
                type="button"
                variant="outline"
                onClick={closePaymentSheet}
                disabled={busyProvider !== null}
                className="h-11 shrink-0 rounded-xl px-4 text-sm"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (selectedOption) void startPayment(selectedOption.id, paymentModalTarget.planId);
                }}
                disabled={!selectedOption || busyProvider !== null}
                className={`h-11 min-w-0 flex-1 gap-2 rounded-xl text-sm font-semibold ${targetMeta.theme.btnPrimary}`}
              >
                {busyProvider ? (
                  <>
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                    <span className="truncate">Opening secure checkout…</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="truncate">{selectedOption?.cta ?? "Pay"}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      ), document.body)}

      <PaymentGuidanceDialog
        isOpen={paymentGuidance !== null}
        onClose={() => setPaymentGuidance(null)}
        error={paymentGuidance?.error}
        packageName={plans.find(p => p.id === paymentGuidance?.planId)?.name}
        onSwitchToStripe={
          paymentGuidance
            ? () => {
                const targetId = paymentGuidance.planId;
                setPaymentGuidance(null);
                void handleStripePayment(targetId);
              }
            : undefined
        }
        onRetry={
          paymentGuidance
            ? () => {
                const targetId = paymentGuidance.planId;
                setPaymentGuidance(null);
                if (paymentGuidance.provider === "arifpay") void handleArifpayPayment(targetId);
                else void handleChapaPayment(targetId);
              }
            : undefined
        }
      />
    </div>
  );
}

function HorizontalPackageSlider({
  section,
  theme,
  live,
  busyId,
  quotes,
  previousPlanId = null,
  onSelectPlan,
  onRequestApproval,
}: {
  section: { name: string; plans: CatalogPlan[] };
  theme: MarketplaceTheme;
  live: CompanySubscription[];
  busyId: string | null;
  quotes: Record<string, PurchaseQuote>;
  /** The seller's expired package: listed first and labelled. */
  previousPlanId?: string | null;
  onSelectPlan: (plan: CatalogPlan) => void;
  onRequestApproval: (plan: CatalogPlan) => void;
}) {
  const orderedPlans = previousPlanId
    ? [...section.plans].sort((a, b) => Number(b.id === previousPlanId) - Number(a.id === previousPlanId))
    : section.plans;
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-plan-card]");
    if (cards.length === 0) return;
    const scrollLeft = el.scrollLeft;
    let closestIndex = 0;
    let closestDistance = Infinity;
    cards.forEach((card, idx) => {
      const distance = Math.abs(card.offsetLeft - cards[0].offsetLeft - scrollLeft);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = idx;
      }
    });
    setActiveIndex(closestIndex);
  };

  const scrollToIndex = (index: number) => {
    const el = containerRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-plan-card]");
    const target = cards[index];
    // Measured from the first card so the track's side padding doesn't offset the snap.
    if (target) {
      el.scrollTo({ left: target.offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
    }
  };

  const scrollPrev = () => scrollToIndex(Math.max(0, activeIndex - 1));
  const scrollNext = () => scrollToIndex(Math.min(section.plans.length - 1, activeIndex + 1));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {section.plans.length > 1
            ? `${activeIndex + 1} of ${section.plans.length} packages`
            : "1 package"}
        </p>

        {/* Arrows on larger screens; phones swipe or use the dots. */}
        {section.plans.length > 1 && (
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={activeIndex === 0}
              aria-label="Previous package"
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 ${theme.arrowBtn}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={activeIndex >= section.plans.length - 1}
              aria-label="Next package"
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 ${theme.arrowBtn}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Horizontal track. No touch-action restriction, so a vertical swipe on a
          card still scrolls the page; horizontal swipes move between packages.
          `relative` keeps the cards' absolutely positioned screen-reader labels
          (sr-only) inside the track's clip. Without it they escape to the right
          of the screen and mobile Chrome widens the page, which pushes fixed
          elements (bottom nav, Checkout sheet) past the screen edge. */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="relative -mx-3 flex scroll-px-3 gap-3 overflow-x-auto px-3 pb-2 snap-x snap-mandatory overscroll-x-contain sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0"
        style={{ scrollbarWidth: "thin" }}
      >
        {orderedPlans.map((plan) => {
          const current = live.find((s) => s.planId === plan.id && s.effectiveStatus === "ACTIVE");
          const overlapping = live.find(
            (s) => s.effectiveStatus === "PENDING" && s.marketplaces.some((m) => plan.marketplaces.includes(m))
          );
          const unpaidCheckout = overlapping?.paymentMethod === "STRIPE" && !overlapping.paymentReference;
          const pending = unpaidCheckout && plan.paymentChannel === "STRIPE" ? undefined : overlapping;
          return (
            <div
              key={plan.id}
              data-plan-card
              className="flex w-[88%] shrink-0 snap-start flex-col sm:w-[300px] md:w-[320px]"
            >
              <PlanCard
                plan={plan}
                theme={theme}
                quote={quotes[plan.id]}
                isCurrent={Boolean(current)}
                isPrevious={plan.id === previousPlanId}
                state={
                  pending
                    ? "pending"
                    : current
                      ? plan.paymentChannel === "FREE" ? "current" : "owned"
                      : "available"
                }
                busy={busyId === plan.id}
                disabled={busyId !== null}
                onSelect={() => (plan.paymentChannel !== "FREE" ? onSelectPlan(plan) : onRequestApproval(plan))}
              />
            </div>
          );
        })}
      </div>

      {/* Pagination dots for slide position */}
      {section.plans.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {section.plans.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => scrollToIndex(i)}
              aria-current={i === activeIndex ? "true" : undefined}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === activeIndex ? `w-5 ${theme.dotActive}` : "w-1.5 bg-slate-300 dark:bg-white/20 hover:bg-slate-400"
              }`}
              aria-label={`Go to package ${i + 1}`}
            />
          ))}
        </div>
      )}


    </div>
  );
}

function PlanCard({
  plan,
  theme,
  quote,
  isCurrent = false,
  isPrevious = false,
  state,
  busy,
  disabled,
  onSelect,
}: {
  plan: CatalogPlan;
  theme: MarketplaceTheme;
  /** Server decision for this plan; absent while quotes load. */
  quote?: PurchaseQuote;
  /** The company holds exactly this plan right now. */
  isCurrent?: boolean;
  /** The seller's expired package (the one to renew). */
  isPrevious?: boolean;
  /** owned = an active paid package the seller may buy again to add posts. */
  state: "current" | "owned" | "pending" | "available";
  busy: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const blocked = quote?.blocked ?? null;
  const blockedLabel: Record<NonNullable<PurchaseQuote["blocked"]>["code"], string> = {
    ALREADY_ACTIVE: isCurrent ? "Current package" : "Included in your package",
    NOT_AN_UPGRADE: "Not an upgrade",
    RENEWAL_SCHEDULED: "Renewal scheduled",
    CREDIT_COVERS_PRICE: "Contact sales to switch",
    FREE_WITH_PAID_ACCESS: "Included in your paid package",
  };
  const card = plan.paymentChannel === "STRIPE";

  return (
    <article
      aria-label={`${plan.name} package`}
      className={`flex h-full flex-col rounded-xl border bg-white dark:bg-slate-900 ${
        state === "current" || state === "owned" || isPrevious
          ? theme.cardSelectedRing
          : theme.cardBorder
      }`}
    >
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {isPrevious && (
                <p className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <RefreshCw className="h-3 w-3" aria-hidden />
                  Your previous package
                </p>
              )}
              <h4 className="truncate text-sm font-semibold text-slate-900 dark:text-white sm:text-base">{plan.name}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">{formatTerm(plan.termMonths, plan.termDays)}</p>
            </div>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              plan.paymentChannel === "FREE"
                ? "bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-200"
                : card
                  ? theme.badge
                  : "bg-sky-100 text-sky-950 dark:bg-sky-500/20 dark:text-sky-200"
            }`}>
              {plan.paymentChannel === "FREE" ? "Free" : card ? "Card" : "Local payment"}
            </span>
          </div>

          <p className="mt-3 text-2xl font-semibold leading-none tracking-tight tabular-nums text-slate-900 dark:text-white">
            {money(plan.price, plan.currency)}
          </p>
          {plan.description && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{plan.description}</p>}

          <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-white/10">
            <PackageFact icon={CalendarDays} label="Package length" value={packageLength(plan.termMonths, plan.termDays ?? 0)} />
            <PackageFact icon={Package} label="Product posting" value={postingLimit(plan.maxListings)} />
            <PackageFact
              icon={Globe2}
              label="Marketplaces"
              value={marketplaces.every(m => plan.marketplaces.includes(m)) ? "All marketplaces" : plan.marketplaces.map(formatMarketplaceLabel).join(", ")}
            />
          </dl>
        </div>
        <div className="mt-4">
          {state === "current" ? (
            <CardNotice icon={CheckCircle2} tone="ok" label="Current package" />
          ) : state === "pending" ? (
            <CardNotice icon={Clock} label="Request pending" />
          ) : (
            <>
              {blocked ? (
                <CardNotice
                  icon={isCurrent || blocked.code === "ALREADY_ACTIVE" || blocked.code === "FREE_WITH_PAID_ACCESS" ? CheckCircle2 : Clock}
                  tone={isCurrent || blocked.code === "ALREADY_ACTIVE" || blocked.code === "FREE_WITH_PAID_ACCESS" ? "ok" : undefined}
                  label={blockedLabel[blocked.code]}
                  message={blocked.message}
                />
              ) : (
                <>
                  {state === "owned" && (
                    <p className={`mb-2 flex items-center gap-1.5 text-xs font-medium ${theme.textAccent}`}>
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                      You have this package. Buying it again adds {plan.maxListings.toLocaleString("en-US")} more {plan.maxListings === 1 ? "post" : "posts"} for a new term.
                    </p>
                  )}
                  {quote?.kind === "UPGRADE" && quote.creditEtb > 0 && (
                    <p className="mb-2 flex items-start gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                      Upgrade from {quote.replaces.map(r => r.planName).join(", ")}. You get {money(String(quote.creditEtb), "ETB")} credit for unused time.
                    </p>
                  )}
                  {quote?.kind === "RENEWAL" && quote.startsAt && (
                    <p className="mb-2 flex items-start gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-300">
                      <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                      Renews your package. The new term starts {shortDate(quote.startsAt)}.
                    </p>
                  )}
                  <Button
                    onClick={onSelect}
                    disabled={disabled}
                    className={`w-full h-10 gap-2 font-medium text-sm transition-colors cursor-pointer ${
                      card || quote?.kind === "UPGRADE"
                        ? theme.btnPrimary
                        : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : quote?.kind === "UPGRADE" ? (
                      <ArrowUpRight className="h-4 w-4" aria-hidden />
                    ) : quote?.kind === "RENEWAL" || isPrevious ? (
                      <RefreshCw className="h-4 w-4" aria-hidden />
                    ) : card ? (
                      <CreditCard className="h-4 w-4" aria-hidden />
                    ) : (
                      <Landmark className="h-4 w-4" aria-hidden />
                    )}
                    {plan.paymentChannel === "FREE"
                      ? "Request free package"
                      : isPrevious
                        ? "Renew package"
                        : quote?.kind === "UPGRADE"
                        ? "Upgrade"
                        : quote?.kind === "RENEWAL"
                          ? "Renew package"
                          : card
                            ? "Pay with card"
                            : "Choose payment method"}
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/** "1 month", "6 months", "1 year", "1 week", or "No expiry" for free packages. */
function packageLength(months: number, days: number) {
  if (days > 0) return termDaysLabel(days);
  if (months === 0) return "No expiry";
  if (months % 12 === 0) return months === 12 ? "1 year" : `${months / 12} years`;
  return months === 1 ? "1 month" : `${months} months`;
}

function postingLimit(maxListings: number) {
  return `Post up to ${maxListings.toLocaleString("en-US")} ${maxListings === 1 ? "product" : "products"}`;
}

/** One compact line per fact; the label stays for screen readers only. */
function PackageFact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden />
      <dt className="sr-only">{label}</dt>
      <dd className="min-w-0 text-xs text-slate-700 dark:text-slate-300">{value}</dd>
    </div>
  );
}

/** Quiet status in place of the buy button (current, pending, or blocked by purchase rules). */
function CardNotice({ icon: Icon, label, message, tone }: { icon: LucideIcon; label: string; message?: string; tone?: "ok" }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-white/[0.04]">
      <p className={`flex items-center gap-1.5 text-xs font-medium ${tone === "ok" ? "text-emerald-700 dark:text-emerald-400" : "text-slate-600 dark:text-slate-300"}`}>
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden /> {label}
      </p>
      {message && <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{message}</p>}
    </div>
  );
}

function StatusPill({ pending }: { pending: boolean }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${pending ? "bg-amber-100 text-amber-950 dark:bg-amber-500/20 dark:text-amber-200" : "bg-emerald-100 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-200"}`}>
      {pending ? "Pending" : "Active"}
    </span>
  );
}

function PanelSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6" role="status" aria-label="Loading packages">
      <div className="space-y-2">
        <div className="h-7 w-40 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-slate-100 dark:bg-white/5" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map(i => (
          <div key={i} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[0.03]" />
        ))}
      </div>
    </div>
  );
}
