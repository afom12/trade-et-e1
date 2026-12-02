import { paymentChannel, type PaymentChannel } from "@/lib/new-pkgcontroller/policy";
import type { SellerPackageCartItem } from "@/lib/seller-package-cart";
import { isWorldCountryCode } from "@/lib/countries";

/**
 * New-seller journey: Packages → Payment → Business details → Seller dashboard.
 *
 * Paid packages are settled through the selected provider before the company
 * exists. Stripe charges USD and Chapa charges ETB, converting as needed.
 * Free packages are filed as pending requests when the company is created.
 */
export const SELLER_JOURNEY_STEPS = ["Packages", "Payment", "Business details", "Dashboard"] as const;
export type SellerJourneyStep = (typeof SELLER_JOURNEY_STEPS)[number];

/** sessionStorage: what the checkout page should charge (planIds, markets, destination). */
export const SELLER_CHECKOUT_REQUEST_KEY = "trade_et_seller_checkout_request";
/** localStorage: lightweight country choice used to tailor payment providers and prefill onboarding. */
export const SELLER_BUSINESS_COUNTRY_KEY = "trade_et_seller_business_country";
/** localStorage: paid Stripe session id, kept until the business details form claims it. */
export const SELLER_PAID_CHECKOUT_KEY = "trade_et_seller_paid_checkout";
export const SELLER_PAID_CHAPA_KEY = "trade_et_seller_paid_chapa";
export const SELLER_PAID_ARIFPAY_KEY = "trade_et_seller_paid_arifpay";
/** Query parameter Stripe returns to the onboarding form with. */
export const CHECKOUT_SESSION_PARAM = "checkout_session";
export const CHAPA_TRANSACTION_PARAM = "chapa_tx_ref";
export const ARIFPAY_NONCE_PARAM = "arifpay_nonce";

export type SellerCheckoutRequest = {
  planIds: string[];
  marketIds: string[];
  destination: string;
  businessCountryCode?: string;
  /** LOCAL_ADMIN = all-ETB cart (local payment); matches the checkout API schema. */
  paymentType?: "STRIPE" | "LOCAL_ADMIN";
};

export type CartByChannel = Record<PaymentChannel, SellerPackageCartItem[]>;

/** Groups cart lines by catalog currency; paid groups can use either provider. */
export function splitCartByPaymentChannel(cart: readonly SellerPackageCartItem[]): CartByChannel {
  const groups: CartByChannel = { STRIPE: [], LOCAL: [], FREE: [] };
  for (const item of cart) {
    groups[paymentChannel({ price: item.price ?? 0, currency: item.currency ?? "ETB" })].push(item);
  }
  return groups;
}

/** Refusal when business details arrive without a payment or a free package. */
export const PAYMENT_REQUIRED_MESSAGE =
  "Pay for your seller package first. Your seller account is created right after payment.";

/**
 * A seller account needs a confirmed payment, or at least one active free
 * package to file. Without either, no company is created.
 */
export function canCreateSellerAccount(input: {
  paid: boolean;
  requestedPlans: ReadonlyArray<{ price: number | string | { toString(): string }; currency: string; isActive: boolean }>;
  /** The seller chose the free trial (International B2B / Africa Regional), which needs no payment. */
  freeTrial?: boolean;
}): boolean {
  return input.paid || input.freeTrial === true || input.requestedPlans.some(plan => plan.isActive && paymentChannel(plan) === "FREE");
}

/** Onboarding form paths only; rejects protocol-relative and backslash tricks. */
export function isSafeOnboardingDestination(value: string): boolean {
  return value.startsWith("/onboarding/") && !value.startsWith("//") && !value.includes("\\");
}

/**
 * Stripe return URL path for the onboarding form. `{CHECKOUT_SESSION_ID}` is a
 * Stripe template and must stay unencoded.
 */
export function onboardingReturnPath(destination: string): string {
  const [path, query = ""] = destination.split("#")[0].split("?");
  const search = new URLSearchParams(query);
  search.delete(CHECKOUT_SESSION_PARAM);
  const rest = search.toString();
  return `${path}?${rest ? `${rest}&` : ""}${CHECKOUT_SESSION_PARAM}={CHECKOUT_SESSION_ID}`;
}

/** Stripe Checkout session ids look like cs_test_… or cs_live_…. */
export function isCheckoutSessionId(value: unknown): value is string {
  return typeof value === "string" && /^cs_(test|live)_[A-Za-z0-9]{10,250}$/.test(value);
}

export function readPaidCheckoutSession(): string | null {
  try {
    const value = localStorage.getItem(SELLER_PAID_CHECKOUT_KEY);
    return isCheckoutSessionId(value) ? value : null;
  } catch {
    return null;
  }
}

export function savePaidCheckoutSession(sessionId: string): void {
  try {
    localStorage.setItem(SELLER_PAID_CHECKOUT_KEY, sessionId);
  } catch {
    // ignore storage errors; the URL still carries the session id
  }
}

export function isChapaOnboardingTransactionReference(value: unknown): value is string {
  return typeof value === "string" && /^te-onboard-[A-Za-z0-9-]{20,100}$/.test(value);
}

export function isSellerPaymentCountry(value: unknown): value is string {
  return isWorldCountryCode(value);
}

export function saveSellerPaymentCountry(country: string): void {
  try {
    localStorage.setItem(SELLER_BUSINESS_COUNTRY_KEY, country);
  } catch {
    // The current checkout request still carries the selection.
  }
}

export function readSellerPaymentCountry(): string | null {
  try {
    const value = localStorage.getItem(SELLER_BUSINESS_COUNTRY_KEY);
    return isSellerPaymentCountry(value) ? value : null;
  } catch {
    return null;
  }
}

export function readPaidChapaTransaction(): string | null {
  try {
    const value = localStorage.getItem(SELLER_PAID_CHAPA_KEY);
    return isChapaOnboardingTransactionReference(value) ? value : null;
  } catch {
    return null;
  }
}

export function savePaidChapaTransaction(transactionReference: string): void {
  try {
    localStorage.setItem(SELLER_PAID_CHAPA_KEY, transactionReference);
  } catch {
    // URL remains the fallback.
  }
}

export function isArifpayOnboardingNonce(value: unknown): value is string {
  return typeof value === "string" && /^te-ob-[A-Za-z0-9-]{20,100}$/.test(value);
}

export function readPaidArifpayNonce(): string | null {
  try {
    const value = localStorage.getItem(SELLER_PAID_ARIFPAY_KEY);
    return isArifpayOnboardingNonce(value) ? value : null;
  } catch {
    return null;
  }
}

export function savePaidArifpayNonce(nonce: string): void {
  try {
    localStorage.setItem(SELLER_PAID_ARIFPAY_KEY, nonce);
  } catch {
    // URL remains the fallback.
  }
}

/** Clears every piece of browser state the new-seller journey left behind. */
export function clearSellerJourneyState(): void {
  try {
    localStorage.removeItem(SELLER_PAID_CHECKOUT_KEY);
    localStorage.removeItem(SELLER_PAID_CHAPA_KEY);
    localStorage.removeItem(SELLER_PAID_ARIFPAY_KEY);
    localStorage.removeItem(SELLER_BUSINESS_COUNTRY_KEY);
    sessionStorage.removeItem(SELLER_CHECKOUT_REQUEST_KEY);
  } catch {
    // ignore storage errors
  }
}
