import type { AfricaAvailability } from "../types";

/** Brand line used across Africa Trade pages and metadata. */
export const AFRICA_TRADE_BRAND = "Africa Trade";
export const AFRICA_TRADE_ENDORSEMENT = "Powered by TradeEthiopia";
export const AFRICA_TRADE_TITLE_SUFFIX = "Africa Trade — Powered by TradeEthiopia";
export const AFRICA_TRADE_BASE_PATH = "/marketplace/africa";

export const AVAILABILITY_LABELS: Record<AfricaAvailability, string> = {
  IN_STOCK: "In stock",
  MADE_TO_ORDER: "Made to order",
  SEASONAL: "Seasonal",
  OUT_OF_STOCK: "Out of stock",
};

/** Flag emoji for a two-letter code (decorative; always paired with the country name). */
export function flagEmoji(code: string | null | undefined): string {
  const upper = (code ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(upper)
    ? String.fromCodePoint(...[...upper].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65))
    : "";
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
