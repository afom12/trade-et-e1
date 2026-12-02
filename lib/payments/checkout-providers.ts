/**
 * Payment providers that may start a NEW checkout.
 *
 * - CHAPA: Ethiopian businesses paying in ETB.
 * - STRIPE: card payments in USD, the only option for businesses outside Ethiopia.
 * - ARIFPAY: switched off for now. Checkouts already started with ArifPay can
 *   still be verified, returned to, reconciled and claimed, so nobody who has
 *   paid loses access. Turning it back on is a one-line change here (the
 *   ARIFPAY_ENABLED environment flags must also be "true").
 *
 * Client-safe: no server imports.
 */
export const NEW_CHECKOUT_PROVIDERS = {
  CHAPA: true,
  STRIPE: true,
  ARIFPAY: false,
} as const;

export type CheckoutProvider = keyof typeof NEW_CHECKOUT_PROVIDERS;

export function canStartCheckout(provider: CheckoutProvider): boolean {
  return NEW_CHECKOUT_PROVIDERS[provider];
}

export const ARIFPAY_UNAVAILABLE_MESSAGE =
  "ArifPay is not available right now. Please pay with Chapa (ETB) or by card (USD).";
