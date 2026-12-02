import type { ServiceCode } from "./policy";

type Feature = { label: string; services: ServiceCode[] };
const feature = (label: string, ...services: ServiceCode[]): Feature => ({ label, services });
const codes = (features: Feature[]) => [...new Set(features.flatMap(item => item.services))];

// Transcribed from the supplied pricing image, in its displayed order.
const free = [
  feature("Business profile", "BUSINESS_PROFILE"),
  feature("3 product listings", "POST_PRODUCTS"),
  feature("Browse marketplace", "BROWSE_MARKETPLACE"),
  feature("Receive inquiries", "RECEIVE_INQUIRIES"),
  feature("Basic support", "BASIC_SUPPORT"),
];
const local = [
  feature("Business profile", "BUSINESS_PROFILE"),
  feature("Up to 50 product listings", "POST_PRODUCTS"),
  feature("Local B2B visibility", "MARKETPLACE_VISIBILITY"),
  feature("Buyer inquiries", "RECEIVE_INQUIRIES"),
  feature("RFQ access", "RFQ_ACCESS"),
  feature("Business verification", "BUSINESS_VERIFICATION"),
  feature("Analytics dashboard", "ANALYTICS"),
  feature("Customer support", "CUSTOMER_SUPPORT"),
];
const shop = [
  feature("Online shop profile", "SHOP_PROFILE"),
  feature("Up to 200 products", "POST_PRODUCTS"),
  feature("Product prices & orders", "PRODUCT_PRICES_ORDERS"),
  feature("Customer inquiries", "RECEIVE_INQUIRIES"),
  feature("Shop location & contact", "SHOP_CONTACT"),
  feature("Promotions & discounts", "PROMOTIONS_DISCOUNTS"),
  feature("Analytics dashboard", "ANALYTICS"),
  feature("Customer support", "CUSTOMER_SUPPORT"),
];
const africa = [
  feature("All Local features (where applicable)", ...codes(local)),
  feature("Up to 150 product listings", "POST_PRODUCTS"),
  feature("Africa marketplace exposure", "MARKETPLACE_VISIBILITY"),
  feature("Buyer & supplier discovery", "BUYER_SUPPLIER_DISCOVERY"),
  feature("RFQ & quotation tools", "RFQ_ACCESS", "QUOTATION_TOOLS"),
  feature("Country targeting", "COUNTRY_TARGETING"),
  feature("Enhanced analytics", "ENHANCED_ANALYTICS"),
  feature("Priority support", "PRIORITY_SUPPORT"),
];
const international = [
  feature("All Africa features", ...codes(africa)),
  feature("Up to 300 product listings", "POST_PRODUCTS"),
  feature("Global marketplace exposure", "MARKETPLACE_VISIBILITY"),
  feature("International buyer inquiries", "RECEIVE_INQUIRIES"),
  feature("Importer/exporter profile", "IMPORT_EXPORT_PROFILE"),
  feature("Product-country targeting", "PRODUCT_COUNTRY_TARGETING"),
  feature("International B2B matchmaking", "B2B_MATCHMAKING"),
  feature("Priority support", "PRIORITY_SUPPORT"),
];
const global = [
  feature("Global storefront profile", "IMPORT_EXPORT_PROFILE"),
  feature("Product listings", "POST_PRODUCTS"),
  feature("Worldwide marketplace exposure", "MARKETPLACE_VISIBILITY"),
  feature("International buyer inquiries", "RECEIVE_INQUIRIES"),
  feature("Product-country targeting", "PRODUCT_COUNTRY_TARGETING"),
  feature("Global B2B matchmaking", "B2B_MATCHMAKING"),
  feature("Priority search placement", "PRIORITY_SEARCH"),
  feature("Advanced analytics", "ADVANCED_ANALYTICS"),
  feature("Priority support", "PRIORITY_SUPPORT"),
];
const all = [
  feature("Local B2B + Local Shop (where applicable)", ...codes(local), ...codes(shop)),
  feature("Africa B2B + Global B2B", ...codes(africa), ...codes(international)),
  feature("Up to 500 product listings", "POST_PRODUCTS"),
  feature("Priority search placement", "PRIORITY_SEARCH"),
  feature("Verified business badge", "VERIFIED_BADGE"),
  feature("Advanced analytics", "ADVANCED_ANALYTICS"),
  feature("Priority RFQ alerts", "PRIORITY_RFQ_ALERTS"),
  feature("Featured products allowance", "FEATURED_PRODUCTS"),
  feature("Dedicated account support", "DEDICATED_ACCOUNT_SUPPORT"),
];
const packages: Record<string, { features: Feature[]; maxListings: number }> = {
  free: { features: free, maxListings: 3 },
  "local-b2b": { features: local, maxListings: 50 },
  "local-shop": { features: shop, maxListings: 200 },
  "africa-b2b": { features: africa, maxListings: 150 },
  "international-b2b": { features: international, maxListings: 300 },
  "global-market": { features: global, maxListings: 300 },
  "all-access": { features: all, maxListings: 500 },
};
export function getPackageFeatures(slug: string) {
  const key = slug === "free" ? slug : /^(local-b2b|local-shop|africa-b2b|global-market|international-b2b|all-access)-(1|6|12)m$/.exec(slug)?.[1];
  const entry = key ? packages[key] : undefined;
  return entry ? { ...entry, services: codes(entry.features) } : undefined;
}

const MARKETPLACE_PACKAGE: Record<string, string> = {
  LOCAL_B2B: "local-b2b",
  LOCAL_SHOP: "local-shop",
  AFRICA_B2B: "africa-b2b",
  INTERNATIONAL_B2B: "international-b2b",
  GLOBAL_MARKET: "global-market",
};

/**
 * Standard services for a new package, so admins no longer pick service codes
 * by hand: Free gets the Free set, a package covering every marketplace gets
 * All Access, otherwise the union of each selected marketplace's standard set.
 */
export function standardServicesFor(marketplaces: readonly string[], allMarketplaces: readonly string[], isFree: boolean): ServiceCode[] {
  if (isFree) return codes(packages.free.features);
  if (allMarketplaces.every(m => marketplaces.includes(m))) return codes(packages["all-access"].features);
  const keys = marketplaces.map(m => MARKETPLACE_PACKAGE[m]).filter((key): key is string => Boolean(key));
  const services = codes(keys.flatMap(key => packages[key].features));
  return services.length ? services : codes(packages.free.features);
}