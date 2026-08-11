/**
 * Best-effort numeric extraction from a free-text price string like
 * "5,200 ETB", "$4,250 / Metric Ton", or "Inquire Bulk Quote". Returns null
 * when no leading numeric amount can be found — callers should treat that
 * as "price on request", not a parsing failure. Mirrors the backfill regex
 * used in the `add_product_price_amount` migration.
 */
export function parsePriceAmount(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const match = raw.replace(/,/g, "").match(/\d+(\.\d+)?/);
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}
