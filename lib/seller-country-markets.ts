import { SELLER_MARKET_STREAMS, type SellerMarketStream } from "@/lib/seller-market-streams";
import { ARIFPAY_UNAVAILABLE_MESSAGE, canStartCheckout } from "@/lib/payments/checkout-providers";

export interface SellerCountry {
  code: string;
  name: string;
  flag: string;
  currency: "ETB" | "USD";
  region: "Ethiopia" | "East Africa" | "Africa" | "Middle East" | "Asia" | "Europe" | "Americas";
}

export const SELLER_COUNTRIES: SellerCountry[] = [
  // Primary Local Host
  { code: "ET", name: "Ethiopia", flag: "🇪🇹", currency: "ETB", region: "Ethiopia" },

  // Regional & Neighboring African Partners
  { code: "KE", name: "Kenya", flag: "🇰🇪", currency: "USD", region: "East Africa" },
  { code: "DJ", name: "Djibouti", flag: "🇩🇯", currency: "USD", region: "East Africa" },
  { code: "SO", name: "Somalia", flag: "🇸🇴", currency: "USD", region: "East Africa" },
  { code: "SD", name: "Sudan", flag: "🇸🇩", currency: "USD", region: "East Africa" },
  { code: "SS", name: "South Sudan", flag: "🇸🇸", currency: "USD", region: "East Africa" },
  { code: "UG", name: "Uganda", flag: "🇺🇬", currency: "USD", region: "East Africa" },
  { code: "RW", name: "Rwanda", flag: "🇷🇼", currency: "USD", region: "East Africa" },
  { code: "TZ", name: "Tanzania", flag: "🇹🇿", currency: "USD", region: "East Africa" },
  { code: "EG", name: "Egypt", flag: "🇪🇬", currency: "USD", region: "Africa" },
  { code: "NG", name: "Nigeria", flag: "🇳🇬", currency: "USD", region: "Africa" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦", currency: "USD", region: "Africa" },
  { code: "GH", name: "Ghana", flag: "🇬🇭", currency: "USD", region: "Africa" },

  // Key Global Trade Partners
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", currency: "USD", region: "Middle East" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", currency: "USD", region: "Middle East" },
  { code: "CN", name: "China", flag: "🇨🇳", currency: "USD", region: "Asia" },
  { code: "IN", name: "India", flag: "🇮🇳", currency: "USD", region: "Asia" },
  { code: "TR", name: "Turkey", flag: "🇹🇷", currency: "USD", region: "Asia" },
  { code: "US", name: "United States", flag: "🇺🇸", currency: "USD", region: "Americas" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", currency: "USD", region: "Europe" },
  { code: "DE", name: "Germany", flag: "🇩🇪", currency: "USD", region: "Europe" },
  { code: "FR", name: "France", flag: "🇫🇷", currency: "USD", region: "Europe" },
  { code: "IT", name: "Italy", flag: "🇮🇹", currency: "USD", region: "Europe" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", currency: "USD", region: "Europe" },
];

export const DEFAULT_SELLER_COUNTRY_CODE = "ET";

/** Local market ids restricted to sellers registered in Ethiopia. */
export const LOCAL_ETHIOPIA_MARKET_IDS = ["local_market", "local_b2b"] as const;

/** Cross-border / export market ids available to international sellers. */
export const INTERNATIONAL_MARKET_IDS = [
  "international_b2b",
  "africa_regional",
  "global_market",
] as const;

export const SELLER_COUNTRY_STORAGE_KEY = "trade_et_seller_country";

export function isEthiopiaCountry(countryCode: string | null | undefined): boolean {
  if (!countryCode) return true;
  return countryCode.trim().toUpperCase() === "ET";
}

export function getCountryByCode(countryCode: string | null | undefined): SellerCountry {
  const code = (countryCode || DEFAULT_SELLER_COUNTRY_CODE).trim().toUpperCase();
  const found = SELLER_COUNTRIES.find((c) => c.code === code);
  if (found) return found;

  // Dynamic fallback for any valid ISO 2-letter country code
  const flag = /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "🌍";

  return {
    code,
    name: code,
    flag,
    currency: code === "ET" ? "ETB" : "USD",
    region: code === "ET" ? "Ethiopia" : "Africa",
  };
}

/**
 * Filter marketplace streams based on seller's country:
 * - Ethiopia: every marketplace, local and cross-border
 * - Any Other Country: Exclusively International B2B, Africa Regional & Global Market
 */
export function getAvailableMarketStreamsForCountry(
  countryCode: string | null | undefined
): SellerMarketStream[] {
  if (isEthiopiaCountry(countryCode)) return SELLER_MARKET_STREAMS;
  return SELLER_MARKET_STREAMS.filter((stream) =>
    INTERNATIONAL_MARKET_IDS.includes(stream.id as typeof INTERNATIONAL_MARKET_IDS[number])
  );
}

/**
 * Default selected market IDs when switching or initializing country:
 * the local markets for Ethiopia, every cross-border market elsewhere.
 */
export function getDefaultMarketsForCountry(
  countryCode: string | null | undefined
): string[] {
  return isEthiopiaCountry(countryCode) ? [...LOCAL_ETHIOPIA_MARKET_IDS] : [...INTERNATIONAL_MARKET_IDS];
}

/** Package Manager marketplaces open only to businesses registered in Ethiopia. */
export const LOCAL_PACKAGE_MARKETPLACES = ["LOCAL_SHOP", "LOCAL_B2B"] as const;

/** Package Manager marketplaces a business in this country may buy packages for. */
export function getPackageMarketplacesForCountry(countryCode: string | null | undefined): string[] {
  const all = ["LOCAL_SHOP", "LOCAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"];
  if (isEthiopiaCountry(countryCode)) return all;
  return all.filter((m) => !(LOCAL_PACKAGE_MARKETPLACES as readonly string[]).includes(m));
}

/** All Access keeps its catalog price/allowance but grants only this country's markets.
 * Partial bundles are not silently trimmed: normal purchase validation still rejects them.
 */
export function scopeAllAccessPlanForCountry<T extends { marketplaces: string[] }>(
  plan: T, countryCode: string | null | undefined,
): T {
  const all = getPackageMarketplacesForCountry("ET");
  if (isEthiopiaCountry(countryCode) || !all.every(m => plan.marketplaces.includes(m))) return plan;
  const allowed = getPackageMarketplacesForCountry(countryCode);
  return { ...plan, marketplaces: plan.marketplaces.filter(m => allowed.includes(m)) };
}

export type PackagePaymentGateway = "CHAPA" | "ARIFPAY" | "STRIPE" | "MANUAL";

/**
 * Payment methods by business country: Ethiopia may pay with Chapa (ETB), card
 * (Stripe) or bank transfer; every other country pays by card only. Providers
 * switched off in lib/payments/checkout-providers.ts (ArifPay for now) are left out.
 */
export function getPaymentGatewaysForCountry(countryCode: string | null | undefined): PackagePaymentGateway[] {
  const gateways: PackagePaymentGateway[] = isEthiopiaCountry(countryCode) ? ["ARIFPAY", "CHAPA", "STRIPE", "MANUAL"] : ["STRIPE"];
  return gateways.filter((gateway) => gateway === "MANUAL" || canStartCheckout(gateway));
}

export const LOCAL_MARKETPLACE_REFUSAL =
  "Local Shop and Local B2B packages are only available to businesses registered in Ethiopia.";
export const LOCAL_PAYMENT_REFUSAL =
  "Chapa and bank transfer are only available to businesses registered in Ethiopia. Please pay by card.";

/**
 * Why a business in this country may not buy these marketplaces with this
 * payment method, or null when it may.
 */
export function countryPurchaseRefusal(
  countryCode: string | null | undefined,
  input: { marketplaces?: readonly string[]; gateway?: PackagePaymentGateway },
): string | null {
  const allowed = getPackageMarketplacesForCountry(countryCode);
  if (input.marketplaces?.some((m) => !allowed.includes(m))) return LOCAL_MARKETPLACE_REFUSAL;
  // A switched-off provider is refused for everyone, with its own reason.
  if (input.gateway === "ARIFPAY" && !canStartCheckout("ARIFPAY")) return ARIFPAY_UNAVAILABLE_MESSAGE;
  if (input.gateway && !getPaymentGatewaysForCountry(countryCode).includes(input.gateway)) return LOCAL_PAYMENT_REFUSAL;
  return null;
}

/**
 * Validates whether a market ID is allowed for a specific country
 */
export function isMarketAllowedForCountry(
  marketId: string,
  countryCode: string | null | undefined
): boolean {
  const available = getAvailableMarketStreamsForCountry(countryCode);
  return available.some((s) => s.id === marketId);
}
