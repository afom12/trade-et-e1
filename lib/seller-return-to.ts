/**
 * "Where the seller was" when a feature sent them to Packages, so after paying
 * they can go straight back to it (post a product, reply to a lead, ...).
 * Carried as `?returnTo=` on the Packages page and through checkout.
 */
export const RETURN_TO_PARAM = "returnTo";

/** Only these in-app areas are offered as a way back; anything else is dropped. */
const ALLOWED_PREFIXES = ["/mydashboard/", "/marketplace/", "/suppliers", "/company/"];

/**
 * A same-origin path the seller may be sent back to, or null. Rejects other
 * origins, protocol-relative and backslash tricks, and the Packages page itself
 * (a loop back to where the seller already is).
 */
export function safeReturnTo(value: string | null | undefined): string | null {
  if (!value || value.length > 300) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\r\n]/.test(value)) return null;
  const path = value.split("#")[0];
  const pathname = path.split("?")[0];
  if (pathname.startsWith("/mydashboard/seller/packages") || pathname === "/packages") return null;
  return ALLOWED_PREFIXES.some(prefix => pathname.startsWith(prefix)) ? path : null;
}

/** Short name of the destination, for "Back to …" and "Continue to …". */
export function returnToLabel(path: string): string {
  const pathname = path.split("?")[0];
  if (pathname.includes("/post-product")) return "Post a product";
  if (pathname.includes("/listings")) return "My listings";
  if (pathname.includes("/leads-inbox")) return "Leads inbox";
  if (pathname.includes("/my-requests")) return "My requests";
  if (pathname.startsWith("/mydashboard/seller")) return "your dashboard";
  if (pathname.startsWith("/marketplace/")) return "the marketplace";
  return "where you left off";
}

/** Link to the seller Packages page that remembers where the seller came from. */
export function packagesHrefFrom(
  companyId: string,
  returnTo: string,
  options: { marketplace?: string; tab?: string; renewPlanId?: string } = {},
): string {
  const search = new URLSearchParams({ companyId });
  if (options.tab) search.set("tab", options.tab);
  if (options.marketplace) search.set("marketplace", options.marketplace);
  // Opens checkout for this plan straight away (lib/seller-package-renewal.ts).
  if (options.renewPlanId) search.set("renew", options.renewPlanId);
  const back = safeReturnTo(returnTo);
  if (back) search.set(RETURN_TO_PARAM, back);
  return `/mydashboard/seller/packages?${search.toString()}`;
}
