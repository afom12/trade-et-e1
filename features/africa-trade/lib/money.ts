/**
 * Money helpers for Africa Trade.
 *
 * Prices are stored as free text (`price`) plus an optional parsed decimal
 * (`priceAmount`, major units). This module converts the decimal to integer
 * minor units so nothing downstream does float arithmetic on money, and it
 * only formats an amount as currency when the currency is actually known.
 * Without a currency the free text is shown exactly as the supplier wrote it.
 */

/** ISO 4217 codes accepted on Africa Trade listings. */
export const AFRICA_TRADE_CURRENCIES = [
  "USD", "EUR", "GBP", "CNY", "AED",
  "ETB", "KES", "NGN", "GHS", "ZAR", "EGP", "MAD", "TZS", "UGX", "RWF",
  "XOF", "XAF", "DZD", "TND", "ZMW", "MZN", "AOA", "BWP", "NAD", "MUR",
  "SDG", "DJF", "SOS", "ERN", "CDF", "MWK", "LRD", "SLE", "GMD", "GNF",
] as const;

export type AfricaTradeCurrency = (typeof AFRICA_TRADE_CURRENCIES)[number];

export function isSupportedCurrency(code: string | null | undefined): code is AfricaTradeCurrency {
  return Boolean(code && (AFRICA_TRADE_CURRENCIES as readonly string[]).includes(code.toUpperCase()));
}

/**
 * Converts a decimal major-unit amount (Prisma Decimal, number or numeric
 * string) to integer minor units. Returns null for anything that is not a
 * finite, non-negative amount. Parses the string form rather than multiplying
 * a float by 100, so 0.29 never becomes 28.999….
 */
export function toMinorUnits(value: unknown): number | null {
  if (value == null) return null;
  const text = typeof value === "string" ? value.trim() : String(value);
  const match = /^(\d+)(?:\.(\d{1,}))?$/.exec(text);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = (match[2] ?? "").padEnd(2, "0");
  // Round half up on the third decimal, if any.
  const cents = Number(fraction.slice(0, 2)) + (Number(fraction[2] ?? "0") >= 5 ? 1 : 0);
  const minor = whole * 100 + cents;
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Formats minor units in the given currency, e.g. 245 + "USD" → "US$2.45". */
export function formatMinor(amountMinor: number, currency: string, locale = "en"): string {
  const major = amountMinor / 100;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toLocaleString(locale)}`;
  }
}

/**
 * The price line shown to buyers: a formatted amount (+ "/ unit") when the
 * currency is known, otherwise the supplier's own text, otherwise
 * "Price on request". Never a made-up number.
 */
export function describePrice(price: {
  display: string;
  amountMinor: number | null;
  currency: string | null;
  unit: string | null;
}): string {
  if (price.amountMinor != null && price.currency) {
    const amount = formatMinor(price.amountMinor, price.currency);
    return price.unit ? `${amount} / ${price.unit}` : amount;
  }
  const text = price.display.trim();
  return text || "Price on request";
}

/** Whole-number major units entered in a filter ("1500") → minor units, or null. */
export function filterAmountToMinor(value: string | null | undefined): number | null {
  if (!value) return null;
  const minor = toMinorUnits(value.trim());
  return minor == null ? null : minor;
}
