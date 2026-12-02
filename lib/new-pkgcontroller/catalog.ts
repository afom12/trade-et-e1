import { getPackageFeatures } from "./package-features";
import { marketplaces, type Marketplace, type ServiceCode } from "./policy";

const free = getPackageFeatures("free")!.services;
const local = getPackageFeatures("local-b2b-1m")!.services;
const shop = getPackageFeatures("local-shop-1m")!.services;
const africa = getPackageFeatures("africa-b2b-1m")!.services;
const international = getPackageFeatures("international-b2b-1m")!.services;
const all = getPackageFeatures("all-access-1m")!.services;

// Source: the pricing image supplied by the user. Terms are calendar months.
const definitions: { slug: string; name: string; description: string; marketplaces: Marketplace[]; currency: "ETB" | "USD"; prices: number[]; maxListings: number; services: ServiceCode[] }[] = [
  { slug: "local-b2b", name: "Local B2B", description: "Sell and connect across Ethiopia.", marketplaces: ["LOCAL_B2B"], currency: "ETB", prices: [1500, 7500, 12000], maxListings: 50, services: local },
  { slug: "local-shop", name: "Local Shop (B2C)", description: "Open your digital shop to Ethiopian customers.", marketplaces: ["LOCAL_SHOP"], currency: "ETB", prices: [2500, 12500, 20000], maxListings: 200, services: shop },
  { slug: "africa-b2b", name: "Africa B2B", description: "Trade across Africa.", marketplaces: ["AFRICA_B2B"], currency: "USD", prices: [49, 249, 449], maxListings: 150, services: africa },
  { slug: "international-b2b", name: "International B2B", description: "Connect with international buyers.", marketplaces: ["INTERNATIONAL_B2B"], currency: "USD", prices: [79, 399, 699], maxListings: 300, services: international },
  { slug: "all-access", name: "All Access", description: "One subscription. Every market.", marketplaces: [...marketplaces], currency: "USD", prices: [129, 649, 1099], maxListings: 500, services: all },
];

export const initialPlans = [
  { slug: "free", name: "Free", description: "Explore. Connect. Grow.", marketplaces: [...marketplaces], currency: "ETB" as const, price: 0, termMonths: 0, maxListings: 3, services: free, isActive: true },
  ...definitions.flatMap(({ prices, ...plan }) => prices.map((price, i) => ({
    ...plan, slug: `${plan.slug}-${[1, 6, 12][i]}m`, price, termMonths: [1, 6, 12][i], isActive: true,
  }))),
];

// Five fixed marketplace cards plus the All Access bundle in the admin catalog;
// billing offers keep their existing IDs.
export const packageGroups = [
  ...definitions.map(({ slug, name, description }) => ({
    slug, name, description, offers: initialPlans.filter(plan => [1, 6, 12].some(months => plan.slug === `${slug}-${months}m`)),
  })),
  { slug: "global-market", name: "Global Market", description: "Sell worldwide with direct export and shipping support.", offers: [] },
];

export function groupPackageOffers<T extends { slug: string }>(plans: T[]) {
  return packageGroups.map(group => ({
    ...group,
    offers: group.offers.map(defaultPlan => ({
      defaultPlan,
      plan: plans.find(plan => plan.slug === defaultPlan.slug),
    })),
  }));
}

// All Access represents all marketplaces combined; other groups map to individual marketplaces.
export function marketplaceOffers<T extends { slug: string; marketplaces: readonly string[]; isActive: boolean }>(groupSlug: string, plans: T[]): T[] {
  const market: Record<string, Marketplace> = {
    "local-b2b": "LOCAL_B2B", "local-shop": "LOCAL_SHOP",
    "africa-b2b": "AFRICA_B2B", "international-b2b": "INTERNATIONAL_B2B",
    "global-market": "GLOBAL_MARKET",
  };
  if (groupSlug === "all-access") {
    return plans.filter(plan => marketplaces.every(m => plan.marketplaces.includes(m as Marketplace)) && !initialPlans.some(standard => standard.slug === plan.slug));
  }
  const destination = market[groupSlug];
  return destination ? plans.filter(plan => plan.marketplaces.includes(destination) && !initialPlans.some(standard => standard.slug === plan.slug)) : [];
}
