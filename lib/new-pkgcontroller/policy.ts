import { z } from "zod";

export const marketplaces = ["LOCAL_SHOP", "LOCAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"] as const;
export const serviceCodes = [
  "BUSINESS_PROFILE", "POST_PRODUCTS", "BROWSE_MARKETPLACE", "RECEIVE_INQUIRIES", "BASIC_SUPPORT",
  "MARKETPLACE_VISIBILITY", "RFQ_ACCESS", "BUSINESS_VERIFICATION", "ANALYTICS", "CUSTOMER_SUPPORT",
  "SHOP_PROFILE", "PRODUCT_PRICES_ORDERS", "SHOP_CONTACT", "PROMOTIONS_DISCOUNTS",
  "BUYER_SUPPLIER_DISCOVERY", "QUOTATION_TOOLS", "COUNTRY_TARGETING", "ENHANCED_ANALYTICS",
  "PRIORITY_SUPPORT", "IMPORT_EXPORT_PROFILE", "PRODUCT_COUNTRY_TARGETING", "B2B_MATCHMAKING",
  "PRIORITY_SEARCH", "VERIFIED_BADGE", "ADVANCED_ANALYTICS", "PRIORITY_RFQ_ALERTS",
  "FEATURED_PRODUCTS", "DEDICATED_ACCOUNT_SUPPORT",
] as const;
export type Marketplace = typeof marketplaces[number];
export type ServiceCode = typeof serviceCodes[number];
export const marketSchema = z.enum(marketplaces);
export const selectionSchema = z.array(marketSchema).min(1, "Select at least one marketplace for this package.").max(50).refine(v => new Set(v).size === v.length, "Duplicate marketplaces.");
const money = z.number().finite().min(0).max(9999999999.99).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.0001, "Use at most two decimal places.");
const planFields = z.object({
  catalogMarketplaceId: z.string().min(1).max(100).nullable().optional(),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/, "Slug must use only lowercase letters, numbers, and hyphens (e.g. standard-package)."),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(1000),
  marketplaces: selectionSchema,
  price: money,
  currency: z.enum(["ETB", "USD"]),
  termMonths: z.number().int().min(0).max(120),
  // Day-based term (7 = weekly). Optional so partial edits never reset it.
  termDays: z.number().int().min(0).max(3650).optional(),
  maxListings: z.number().int().min(0).max(100000),
  services: z.array(z.enum(serviceCodes)).min(1, "Select at least one service for this package.").max(serviceCodes.length).refine(v => new Set(v).size === v.length, "Duplicate services."),
  isActive: z.boolean().default(true),
}).strict();
// Remove the create default before making fields optional: a partial edit must
// never silently reactivate an archived offer.
export const planPatchSchema = planFields.omit({ isActive: true }).partial()
  .extend({ isActive: z.boolean().optional() })
  .refine(v => Object.keys(v).length > 0, "Provide at least one change.");
export const planSchema = planFields
  .refine(v => !(v.termMonths > 0 && (v.termDays ?? 0) > 0), "Set the billing term in months or in days, not both.")
  .refine(v => v.termMonths !== 0 || (v.termDays ?? 0) !== 0 || v.price === 0, "Only free plans can have an unlimited term.")
  .transform(v => ({ ...v, termDays: v.termDays ?? 0, marketplaces: [...v.marketplaces].sort(), services: [...v.services].sort() }));
export const requestSchema = z.object({
  companyId: z.string().min(1).max(100),
  requestKey: z.string().uuid(),
  marketplaces: selectionSchema,
  planIds: z.array(z.string().min(1).max(100)).min(1).max(5).refine(v => new Set(v).size === v.length, "Duplicate plans."),
}).strict();
export const reviewSchema = z.discriminatedUnion("action", [
  z.object({ id: z.string().min(1), action: z.literal("APPROVE"), paidAmount: money,
    paymentReference: z.string().trim().min(3).max(200).optional(), paidAt: z.iso.datetime().optional(), note: z.string().trim().max(1000).optional() }).strict(),
  z.object({ id: z.string().min(1), action: z.enum(["REJECT", "CANCEL"]), note: z.string().trim().min(1).max(1000) }).strict(),
]);

export const checkoutSchema = z.object({
  companyId: z.string().min(1).max(100),
  /** One Stripe session can pay several non-overlapping international packages. */
  planIds: z.array(z.string().min(1).max(100)).min(1).max(5).refine(v => new Set(v).size === v.length, "Duplicate plans."),
  /** Same-origin path to return to after Stripe checkout. */
  returnTo: z.string().max(512).optional(),
}).strict();

/**
 * Admin correction of a recorded local payment. The amount is not editable:
 * approval requires it to equal the package price snapshot.
 */
export const paymentEditSchema = z.object({
  id: z.string().min(1).max(100),
  paymentReference: z.string().trim().min(3).max(200).optional(),
  paidAt: z.iso.datetime().optional(),
  note: z.string().trim().min(1, "Give a reason for the correction.").max(1000),
}).strict().refine(v => v.paymentReference !== undefined || v.paidAt !== undefined, "Change the reference or the received time.");

/** Admin soft delete of a recorded local payment; a reason is required. */
export const paymentVoidSchema = z.object({
  id: z.string().min(1).max(100),
  note: z.string().trim().min(1, "Give a reason for deleting this payment.").max(1000),
}).strict();

/**
 * Card payments are verified by Stripe and stay read-only. Rows recorded before
 * the paymentMethod column existed default to MANUAL, so the `stripe:`
 * reference prefix also marks a card payment.
 */
export function isCardPayment(row: { paymentMethod?: string | null; paymentReference?: string | null }) {
  return row.paymentMethod === "STRIPE" || Boolean(row.paymentReference?.startsWith("stripe:"));
}

/** Label for a day-based term: 1 day, 2 weeks, 10 days. */
export function termDaysLabel(days: number): string {
  if (days % 7 === 0) return days === 7 ? "1 week" : `${days / 7} weeks`;
  return days === 1 ? "1 day" : `${days} days`;
}

export type PaymentChannel = "FREE" | "LOCAL" | "STRIPE";

/**
 * How a package is paid for. ETB packages are paid locally and confirmed by
 * an admin in Package Manager; USD (international) packages are paid by card
 * through Stripe and activate automatically once Stripe confirms payment.
 */
export function paymentChannel(plan: { price: number | string | { toString(): string }; currency: string }): PaymentChannel {
  if (Number(plan.price.toString()) === 0) return "FREE";
  return plan.currency === "USD" ? "STRIPE" : "LOCAL";
}

/** End of a term that starts at start. Day-based terms win; 0 + 0 = no expiry. */
export function termEnd(start: Date, months: number, days = 0): Date | null {
  if (days > 0) return new Date(start.getTime() + days * 86400000);
  if (months === 0) return null;
  const end = new Date(start);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(day, last));
  return end;
}
export function effectiveStatus(s: { status: string; startDate: Date | null; endDate: Date | null }, now = new Date()) {
  if (s.status !== "ACTIVE") return s.status;
  if (!s.startDate || s.startDate > now) return "PENDING";
  return s.endDate && s.endDate <= now ? "EXPIRED" : "ACTIVE";
}
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function doMarketplacesOverlap(marketsA: readonly string[], marketsB: readonly string[]): boolean {
  return marketsA.some(m => marketsB.includes(m));
}

export function isAllAccessPlan(markets: readonly string[]): boolean {
  return marketplaces.every(m => markets.includes(m));
}

export function validateCoverage(selected: readonly string[], plans: { marketplaces: string[] }[]) {
  // Each selected market must be covered. Bundles can include extra markets.
  return selected.every(m => plans.some(p => p.marketplaces.includes(m))) &&
    plans.every(p => p.marketplaces.some(m => selected.includes(m))) &&
    plans.every((p, i) => plans.every((q, j) => i === j || !p.marketplaces.some(m => q.marketplaces.includes(m))));
}

