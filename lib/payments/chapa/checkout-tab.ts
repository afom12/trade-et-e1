/**
 * Chapa checkout runs in the same tab. After its receipt Chapa sends the payer
 * to the Return URL (set per checkout, and in the Chapa dashboard). The payment
 * started from a page is remembered for that tab, so a payer who comes back
 * with Back or Chapa's "Go back" instead is still routed through the return
 * route, which settles or closes the payment. Browser-safe: no server imports.
 */

const KEY = "trade_et_chapa_started";
/** Older than this, a remembered checkout is no longer checked on return. */
export const STARTED_CHECKOUT_TTL_MS = 2 * 60 * 60_000;

export type StartedChapaCheckout = { reference: string; page: string; startedAt: number };

export function chapaVerifyPath(transactionReference: string) {
  return `/api/payments/chapa/verify/${encodeURIComponent(transactionReference)}`;
}

/** The browser return route, which settles the payment and redirects to the right page. */
export function chapaReturnPath(transactionReference: string) {
  return `/api/payments/chapa/return/${encodeURIComponent(transactionReference)}`;
}

export function rememberStartedChapaCheckout(reference: string, page: string, now = Date.now()) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ reference, page, startedAt: now } satisfies StartedChapaCheckout));
  } catch {
    // Storage unavailable: the Return URL still brings the payer back.
  }
}

/** The checkout started from `page` in this tab, if recent. */
export function readStartedChapaCheckout(page: string, now = Date.now()): StartedChapaCheckout | null {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as StartedChapaCheckout | null;
    if (!stored || typeof stored.reference !== "string" || stored.page !== page) return null;
    return now - stored.startedAt > STARTED_CHECKOUT_TTL_MS ? null : stored;
  } catch {
    return null;
  }
}

export function clearStartedChapaCheckout() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
