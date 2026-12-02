/**
 * Which package a seller renews from My Listings: the one they already had,
 * so "Renew" goes straight to checkout for that plan instead of the full catalog.
 */

export type RenewablePackage = {
  planId: string;
  planName: string;
  /** PENDING: a payment for this marketplace is already open. EXPIRED: the last paid package ended. */
  status: "PENDING" | "EXPIRED";
};

/** A row of GET /api/new-pkgcontroller/subscriptions (newest first). */
export type SubscriptionRow = {
  planId: string;
  planName: string;
  marketplaces: string[];
  effectiveStatus: string;
  price?: string | number | null;
};

/** Query param on the seller Packages page that opens checkout for one plan. */
export const RENEW_PLAN_PARAM = "renew";

export function pickRenewablePackage(rows: SubscriptionRow[], marketplace: string): RenewablePackage | null {
  const forMarketplace = rows.filter((row) => row.marketplaces.includes(marketplace));
  // An open payment comes first: paying it is the renewal.
  const pending = forMarketplace.find((row) => row.effectiveStatus === "PENDING");
  if (pending) return { planId: pending.planId, planName: pending.planName, status: "PENDING" };
  // Free and trial packages are not renewed; the seller picks a paid one instead.
  const ended = forMarketplace.find((row) => row.effectiveStatus === "EXPIRED" && Number(row.price ?? 0) > 0);
  return ended ? { planId: ended.planId, planName: ended.planName, status: "EXPIRED" } : null;
}

/** Plan ids are cuids/uuids; anything else in the URL is ignored. */
export function parseRenewPlanId(value: string | null | undefined): string | null {
  return value && /^[A-Za-z0-9_-]{1,100}$/.test(value) ? value : null;
}
