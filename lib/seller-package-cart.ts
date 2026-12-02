import { termDaysLabel, type Marketplace } from "@/lib/new-pkgcontroller/policy";

export type BillingPeriod = "monthly" | "six_months" | "yearly";

export const BILLING_PERIOD_TO_MONTHS: Record<BillingPeriod, number> = {
  monthly: 1,
  six_months: 6,
  yearly: 12,
};

export const MONTHS_TO_BILLING_PERIOD: Record<number, BillingPeriod> = {
  1: "monthly",
  6: "six_months",
  12: "yearly",
};

export const BILLING_PERIOD_LABELS: Record<BillingPeriod, string> = {
  monthly: "1 month",
  six_months: "6 months",
  yearly: "1 year",
};

export interface MarketplacePlan {
  id: string;
  marketId: string;
  marketplace: Marketplace;
  name: string;
  currency: "ETB" | "USD";
  prices: Record<BillingPeriod, number>;
  slugs: Record<BillingPeriod, string>;
  planIds?: Partial<Record<BillingPeriod, string>>;
}

export interface AllAccessPlan {
  id: string;
  name: string;
  currency: "ETB" | "USD";
  prices: Record<BillingPeriod, number>;
  slugs: Record<BillingPeriod, string>;
  planIds?: Partial<Record<BillingPeriod, string>>;
}

export interface FreePlan {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  currency: "ETB";
  features: string[];
}

export type SellerPackageCartItem = {
  marketId: string;
  planId: string;
  billingPeriod: BillingPeriod;
  slug?: string;
  name?: string;
  price?: number;
  currency?: "ETB" | "USD";
  termMonths?: number;
  termDays?: number;
  maxListings?: number;
};

export interface RawLivePackage {
  id: string;
  slug: string;
  name: string;
  description?: string;
  price: string | number;
  currency: string;
  termMonths: number;
  termDays?: number;
  marketplaces: string[];
  maxListings?: number;
  services?: string[];
  isActive?: boolean;
}

export interface SellerCatalogPackage {
  id: string;
  slug: string;
  name: string;
  description: string;
  marketplaces: string[];
  price: number;
  currency: "ETB" | "USD";
  termMonths: number;
  termDays?: number;
  maxListings: number;
  services?: string[];
  isActive?: boolean;
}

export const STREAM_TO_MARKETPLACE: Record<string, Marketplace> = {
  local_b2b: "LOCAL_B2B",
  africa_regional: "AFRICA_B2B",
  international_b2b: "INTERNATIONAL_B2B",
  local_market: "LOCAL_SHOP",
  global_market: "GLOBAL_MARKET",
};

export const MARKETPLACE_TO_STREAM: Record<Marketplace, string> = {
  LOCAL_B2B: "local_b2b",
  AFRICA_B2B: "africa_regional",
  INTERNATIONAL_B2B: "international_b2b",
  LOCAL_SHOP: "local_market",
  GLOBAL_MARKET: "global_market",
};

/** localStorage key for packages chosen in the Become-seller journey. */
export const SELLER_PACKAGE_CART_KEY = "trade_et_seller_package_cart";

/** True when a Become-seller cart is waiting to be submitted after onboarding. */
export function hasSavedPackageCart(): boolean {
  try {
    const items = JSON.parse(localStorage.getItem(SELLER_PACKAGE_CART_KEY) ?? "[]");
    return Array.isArray(items) && items.length > 0;
  } catch {
    return false;
  }
}

/**
 * The saved cart is only for packages picked before the company existed. A
 * seller who already has a company buys packages from the Packages page, so
 * a leftover cart must not send them back to package selection.
 */
/** Marketplaces whose free trial was chosen in the Sell journey (lib/seller-onboarding-trial.ts). */
export const SELLER_TRIAL_MARKETS_KEY = "trade_et_seller_trial_markets";

export function clearSavedPackageCart(): void {
  try {
    localStorage.removeItem(SELLER_PACKAGE_CART_KEY);
    localStorage.removeItem(SELLER_TRIAL_MARKETS_KEY);
  } catch {
    // ignore localStorage errors
  }
}

export const SELLER_PACKAGE_CATALOG_URL =
  "/api/new-pkgcontroller?marketplace=LOCAL_B2B&marketplace=LOCAL_SHOP&marketplace=AFRICA_B2B&marketplace=INTERNATIONAL_B2B&marketplace=GLOBAL_MARKET";

export function formatServiceLabel(code: string): string {
  return code.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, character => character.toUpperCase()).replaceAll("Rfq", "RFQ").replaceAll("B2b", "B2B");
}

export function formatMarketplaceLabel(marketplace: string): string {
  const labels: Record<string, string> = {
    LOCAL_SHOP: "Local Market", LOCAL_B2B: "Local B2B", AFRICA_B2B: "Africa Regional",
    INTERNATIONAL_B2B: "International B2B", GLOBAL_MARKET: "Global Market",
  };
  return labels[marketplace] ?? formatServiceLabel(marketplace);
}

export function formatTerm(months: number, days = 0): string {
  if (days > 0) return termDaysLabel(days);
  if (months === 0) return "Forever";
  if (months === 1) return "Monthly";
  if (months === 6) return "6 months";
  if (months === 12) return "Annual";
  return `${months} months`;
}

export function formatPackageTitle(pkg: { name: string; termMonths: number; slug?: string }): string {
  if (/^(Local (Shop|B2B)|Africa B2B|International B2B|All Access)/i.test(pkg.name)) {
    return formatTerm(pkg.termMonths);
  }
  return pkg.name;
}

/**
 * Real canonical plan definitions matching the database seeds and admin package catalog.
 * 1) Local B2B = Local B2B
 * 2) African B2B = African Region
 * 3) International B2B = International B2B
 * 4) Local B2C = Local Market
 */
export const REAL_FREE_PLAN: FreePlan = {
  id: "free-starter",
  slug: "free",
  name: "Free",
  description: "Explore TradeEthiopia with a basic business profile.",
  price: 0,
  currency: "ETB",
  features: ["Business profile", "3 product listings", "Basic support"],
};

export const REAL_MARKETPLACE_PLANS: MarketplacePlan[] = [
  {
    id: "local-market-plan",
    marketId: "local_market",
    marketplace: "LOCAL_SHOP",
    name: "Local Shop (B2C)",
    currency: "ETB",
    prices: { monthly: 2500, six_months: 12500, yearly: 20000 },
    slugs: { monthly: "local-shop-1m", six_months: "local-shop-6m", yearly: "local-shop-12m" },
  },
  {
    id: "local-b2b-plan",
    marketId: "local_b2b",
    marketplace: "LOCAL_B2B",
    name: "Local B2B",
    currency: "ETB",
    prices: { monthly: 1500, six_months: 7500, yearly: 12000 },
    slugs: { monthly: "local-b2b-1m", six_months: "local-b2b-6m", yearly: "local-b2b-12m" },
  },
  {
    id: "africa-b2b-plan",
    marketId: "africa_regional",
    marketplace: "AFRICA_B2B",
    name: "Africa B2B",
    currency: "USD",
    prices: { monthly: 49, six_months: 249, yearly: 449 },
    slugs: { monthly: "africa-b2b-1m", six_months: "africa-b2b-6m", yearly: "africa-b2b-12m" },
  },
  {
    id: "international-b2b-plan",
    marketId: "international_b2b",
    marketplace: "INTERNATIONAL_B2B",
    name: "International B2B",
    currency: "USD",
    prices: { monthly: 79, six_months: 399, yearly: 699 },
    slugs: { monthly: "international-b2b-1m", six_months: "international-b2b-6m", yearly: "international-b2b-12m" },
  },
];

export const REAL_ALL_ACCESS_PLAN: AllAccessPlan = {
  id: "premium-all-markets",
  name: "All Access",
  currency: "USD",
  prices: { monthly: 129, six_months: 649, yearly: 1099 },
  slugs: { monthly: "all-access-1m", six_months: "all-access-6m", yearly: "all-access-12m" },
};

// Aliases for seamless backward compatibility
export const MOCK_FREE_PLAN = REAL_FREE_PLAN;
export const MOCK_MARKETPLACE_PLANS = REAL_MARKETPLACE_PLANS;
export const MOCK_ALL_ACCESS_PLAN = REAL_ALL_ACCESS_PLAN;

/**
 * Returns all active packages created for a given marketplace.
 * Filters out Free and All Access packages.
 * Sorts packages by termMonths ascending, then price ascending.
 */
export function getPackagesForMarket(
  marketId: string,
  livePackages: RawLivePackage[] = [],
): SellerCatalogPackage[] {
  const marketplaceEnum = STREAM_TO_MARKETPLACE[marketId];
  if (!marketplaceEnum) return [];

  const filtered = livePackages.filter((pkg) => {
    if (pkg.isActive === false) return false;
    if (pkg.slug === "free" || Number(pkg.price) === 0) return false;
    if (isAllAccessPackage(pkg)) return false;
    return Array.isArray(pkg.marketplaces) && pkg.marketplaces.includes(marketplaceEnum);
  });

  if (filtered.length > 0) {
    return filtered
      .map((pkg) => ({
        id: pkg.id,
        slug: pkg.slug,
        name: pkg.name,
        description: pkg.description || "",
        marketplaces: pkg.marketplaces,
        price: typeof pkg.price === "number" ? pkg.price : parseFloat(String(pkg.price)) || 0,
        currency: (pkg.currency === "USD" ? "USD" : "ETB") as "ETB" | "USD",
        termMonths: pkg.termMonths,
        termDays: pkg.termDays ?? 0,
        maxListings: pkg.maxListings || 0,
        services: pkg.services,
        isActive: pkg.isActive !== false,
      }))
      .sort((a, b) => {
        if (a.termMonths !== b.termMonths) return a.termMonths - b.termMonths;
        return a.price - b.price;
      });
  }

  // Fallback to baseline canonical plans if live packages not yet loaded
  const basePlan = REAL_MARKETPLACE_PLANS.find((p) => p.marketId === marketId);
  if (!basePlan) return [];

  return (["monthly", "six_months", "yearly"] as BillingPeriod[]).map((period) => ({
    id: `${basePlan.id}-${period}`,
    slug: basePlan.slugs[period],
    name: basePlan.name,
    description: "",
    marketplaces: [basePlan.marketplace],
    price: basePlan.prices[period],
    currency: basePlan.currency,
    termMonths: BILLING_PERIOD_TO_MONTHS[period],
    maxListings:
      basePlan.marketplace === "LOCAL_SHOP"
        ? 200
        : basePlan.marketplace === "LOCAL_B2B"
          ? 50
          : basePlan.marketplace === "AFRICA_B2B"
            ? 150
            : 300,
    isActive: true,
  }));
}

/**
 * Recognizes All Access bundles, including custom catalog names.
 */
export function isAllAccessPackage(pkg: Pick<RawLivePackage, "slug" | "name" | "marketplaces">): boolean {
  if (pkg.slug === "free") return false;
  return pkg.slug.startsWith("all-access-") || pkg.name.trim().toLowerCase() === "all access" ||
    ["LOCAL_B2B", "LOCAL_SHOP", "AFRICA_B2B", "INTERNATIONAL_B2B", "GLOBAL_MARKET"].every(m => pkg.marketplaces.includes(m));
}

/** Returns active All Access packages, or catalog defaults when none exist. */
export function getAllAccessPackages(
  livePackages: RawLivePackage[] = [],
): SellerCatalogPackage[] {
  const filtered = livePackages.filter((pkg) => {
    if (pkg.isActive === false) return false;
    return isAllAccessPackage(pkg);
  });

  if (filtered.length > 0) {
    return filtered
      .map((pkg) => ({
        id: pkg.id,
        slug: pkg.slug,
        name: pkg.name,
        description: pkg.description || "One subscription. Every market.",
        marketplaces: pkg.marketplaces,
        price: typeof pkg.price === "number" ? pkg.price : parseFloat(String(pkg.price)) || 0,
        currency: (pkg.currency === "ETB" ? "ETB" : "USD") as "ETB" | "USD",
        termMonths: pkg.termMonths,
        termDays: pkg.termDays ?? 0,
        maxListings: pkg.maxListings || 500,
        services: pkg.services,
        isActive: pkg.isActive !== false,
      }))
      .sort((a, b) => a.termMonths - b.termMonths);
  }

  return (["monthly", "six_months", "yearly"] as BillingPeriod[]).map((period) => ({
    id: `${REAL_ALL_ACCESS_PLAN.id}-${period}`,
    slug: REAL_ALL_ACCESS_PLAN.slugs[period],
    name: REAL_ALL_ACCESS_PLAN.name,
    description: "One subscription. Every market.",
    marketplaces: ["LOCAL_B2B", "LOCAL_SHOP", "AFRICA_B2B", "INTERNATIONAL_B2B", "GLOBAL_MARKET"],
    price: REAL_ALL_ACCESS_PLAN.prices[period],
    currency: REAL_ALL_ACCESS_PLAN.currency,
    termMonths: BILLING_PERIOD_TO_MONTHS[period],
    maxListings: 500,
    isActive: true,
  }));
}

/**
 * Merges live packages from the API with canonical baseline plans.
 * If live packages are fetched from the database, the latest prices and database cuid references are applied.
 */
export function mergeWithLivePackages(
  livePackages: RawLivePackage[],
  basePlans: MarketplacePlan[] = REAL_MARKETPLACE_PLANS,
  baseAllAccess: AllAccessPlan = REAL_ALL_ACCESS_PLAN,
): { marketplacePlans: MarketplacePlan[]; allAccessPlan: AllAccessPlan } {
  if (!livePackages || livePackages.length === 0) {
    return {
      marketplacePlans: basePlans,
      allAccessPlan: baseAllAccess,
    };
  }

  const updatedPlans = basePlans.map((plan) => ({
    ...plan,
    prices: { ...plan.prices },
    slugs: { ...plan.slugs },
    planIds: { ...plan.planIds },
  }));

  const updatedAllAccess: AllAccessPlan = {
    ...baseAllAccess,
    prices: { ...baseAllAccess.prices },
    slugs: { ...baseAllAccess.slugs },
    planIds: { ...baseAllAccess.planIds },
  };

  for (const pkg of livePackages) {
    const period = MONTHS_TO_BILLING_PERIOD[pkg.termMonths];
    if (!period) continue;
    const priceNum = typeof pkg.price === "number" ? pkg.price : parseFloat(String(pkg.price));
    if (isNaN(priceNum)) continue;

    if (pkg.slug.startsWith("all-access-")) {
      updatedAllAccess.prices[period] = priceNum;
      updatedAllAccess.slugs[period] = pkg.slug;
      if (!updatedAllAccess.planIds) updatedAllAccess.planIds = {} as Record<BillingPeriod, string>;
      updatedAllAccess.planIds[period] = pkg.id;
      if (pkg.currency === "USD" || pkg.currency === "ETB") {
        updatedAllAccess.currency = pkg.currency;
      }
      continue;
    }

    for (const plan of updatedPlans) {
      const slugMatch =
        (plan.marketId === "local_b2b" && pkg.slug.startsWith("local-b2b-")) ||
        (plan.marketId === "local_market" && pkg.slug.startsWith("local-shop-")) ||
        (plan.marketId === "africa_regional" && pkg.slug.startsWith("africa-b2b-")) ||
        (plan.marketId === "international_b2b" && pkg.slug.startsWith("international-b2b-"));

      if (slugMatch) {
        plan.prices[period] = priceNum;
        plan.slugs[period] = pkg.slug;
        if (!plan.planIds) plan.planIds = {} as Record<BillingPeriod, string>;
        plan.planIds[period] = pkg.id;
        if (pkg.currency === "USD" || pkg.currency === "ETB") {
          plan.currency = pkg.currency;
        }
        break;
      }
    }
  }

  return {
    marketplacePlans: updatedPlans,
    allAccessPlan: updatedAllAccess,
  };
}

export function getMarketplacePlan(
  marketId: string,
  plans: MarketplacePlan[] = REAL_MARKETPLACE_PLANS,
): MarketplacePlan | undefined {
  return plans.find((plan) => plan.marketId === marketId);
}

export function buildSellerPackageCart(
  selectedMarketIds: string[],
  billingByMarket: Record<string, BillingPeriod>,
  allAccessSelected: boolean,
  allAccessBillingPeriod: BillingPeriod = "monthly",
  plans: MarketplacePlan[] = REAL_MARKETPLACE_PLANS,
  allAccessPlan: AllAccessPlan = REAL_ALL_ACCESS_PLAN,
): SellerPackageCartItem[] {
  if (allAccessSelected) {
    return [
      {
        marketId: "all_markets",
        planId: allAccessPlan.id,
        billingPeriod: allAccessBillingPeriod,
      },
    ];
  }

  return selectedMarketIds.flatMap((marketId) => {
    const plan = getMarketplacePlan(marketId, plans);
    return plan
      ? [{ marketId, planId: plan.id, billingPeriod: billingByMarket[marketId] ?? "monthly" }]
      : [];
  });
}

export function getCartItemPrice(
  item: SellerPackageCartItem,
  plans: MarketplacePlan[] = REAL_MARKETPLACE_PLANS,
  allAccessPlan: AllAccessPlan = REAL_ALL_ACCESS_PLAN,
): number {
  if (typeof item.price === "number") {
    return item.price;
  }
  const plan =
    item.planId === allAccessPlan.id ||
    item.marketId === "all_markets" ||
    Object.values(allAccessPlan.planIds ?? {}).includes(item.planId)
      ? allAccessPlan
      : plans.find(
          (candidate) =>
            candidate.id === item.planId ||
            candidate.marketId === item.marketId ||
            Object.values(candidate.planIds ?? {}).includes(item.planId),
        );
  return plan ? plan.prices[item.billingPeriod] : 0;
}

export function getSellerCartTotals(
  items: SellerPackageCartItem[],
  plans: MarketplacePlan[] = REAL_MARKETPLACE_PLANS,
  allAccessPlan: AllAccessPlan = REAL_ALL_ACCESS_PLAN,
): Record<string, number> {
  return items.reduce<Record<string, number>>((totals, item) => {
    if (typeof item.price === "number" && item.currency) {
      totals[item.currency] = (totals[item.currency] ?? 0) + item.price;
      return totals;
    }
    const plan =
      item.planId === allAccessPlan.id ||
      item.marketId === "all_markets" ||
      Object.values(allAccessPlan.planIds ?? {}).includes(item.planId)
        ? allAccessPlan
        : plans.find(
            (candidate) =>
              candidate.id === item.planId ||
              candidate.marketId === item.marketId ||
              Object.values(candidate.planIds ?? {}).includes(item.planId),
          );
    if (!plan) return totals;
    totals[plan.currency] = (totals[plan.currency] ?? 0) + plan.prices[item.billingPeriod];
    return totals;
  }, {});
}

export function formatPackagePrice(amount: number, currency = "ETB"): string {
  if (amount === 0) return "Free";
  return `${currency} ${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export const formatMockPackagePrice = formatPackagePrice;
