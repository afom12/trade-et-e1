/**
 * Currency Formatting & Exchange Rate Utilities
 * 
 * Provides dynamic rate conversion between ETB (Ethiopian Birr) and USD ($),
 * clean price formatting, and request geo-location detection.
 */

export const DEFAULT_ETB_TO_USD_RATE = 125.0;

let dynamicExchangeRate: number | null = null;

/**
 * Resolves the active ETB to USD exchange rate.
 * Priority: Runtime admin override > Environment config > Default fallback (125.0).
 */
export function getExchangeRate(): number {
  if (dynamicExchangeRate !== null && dynamicExchangeRate > 0) {
    return dynamicExchangeRate;
  }

  const envRate =
    process.env.ETB_TO_USD_RATE ||
    process.env.NEXT_PUBLIC_ETB_TO_USD_RATE;
  
  if (!envRate) return DEFAULT_ETB_TO_USD_RATE;
  const parsed = parseFloat(envRate);
  return isNaN(parsed) || parsed <= 0 ? DEFAULT_ETB_TO_USD_RATE : parsed;
}

/**
 * Allows administrators to update the runtime ETB to USD exchange rate.
 */
export function setExchangeRate(rate: number): number {
  if (rate > 0) {
    dynamicExchangeRate = rate;
    process.env.ETB_TO_USD_RATE = String(rate);
  }
  return getExchangeRate();
}

/**
 * Converts an amount in Ethiopian Birr (ETB) to USD ($).
 */
export function convertEtbToUsd(amountEtb: number, rate?: number): number {
  const activeRate = rate && rate > 0 ? rate : getExchangeRate();
  if (amountEtb <= 0) return 0;
  // Round cleanly to 2 decimal places
  return Math.round((amountEtb / activeRate) * 100) / 100;
}

/**
 * Converts an amount in USD ($) to Ethiopian Birr (ETB).
 */
export function convertUsdToEtb(amountUsd: number, rate?: number): number {
  const activeRate = rate && rate > 0 ? rate : getExchangeRate();
  if (amountUsd <= 0) return 0;
  return Math.round(amountUsd * activeRate);
}

/**
 * Formats a numeric price into a human-readable string with currency label.
 * e.g., formatCurrency(127.2, "USD") => "$127.20 USD"
 *       formatCurrency(15900, "ETB") => "15,900 ETB"
 */
export function formatCurrency(amount: number, currency: "USD" | "ETB" | string = "ETB"): string {
  const normalizedCurr = (currency || "ETB").toUpperCase();
  if (amount === 0) return "Free";

  if (normalizedCurr === "USD") {
    const formatted = amount % 1 === 0 
      ? amount.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })
      : amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `$${formatted} USD`;
  }

  const formatted = amount.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return `${formatted} ETB`;
}

/**
 * Inspects incoming request headers to determine if the user is outside Ethiopia.
 * Returns "USD" if the request originates outside Ethiopia (country code != "ET"),
 * otherwise returns "ETB".
 */
export function detectUserCurrencyFromHeaders(
  headerMap: Headers | Record<string, string | string[] | undefined> | null | undefined
): "USD" | "ETB" {
  if (!headerMap) return "ETB";

  const getHeader = (key: string): string | null => {
    if (typeof (headerMap as Headers).get === "function") {
      return (headerMap as Headers).get(key);
    }
    const val = (headerMap as Record<string, string | string[] | undefined>)[key.toLowerCase()] ||
      (headerMap as Record<string, string | string[] | undefined>)[key];
    if (Array.isArray(val)) return val[0] || null;
    return (val as string) || null;
  };

  const countryCode =
    getHeader("x-vercel-ip-country") ||
    getHeader("cf-ipcountry") ||
    getHeader("x-country-code") ||
    getHeader("cloudfront-viewer-country");

  if (countryCode && countryCode.trim().toUpperCase() !== "ET") {
    return "USD";
  }

  return "ETB";
}
