export interface SellerStatusPayload {
  authenticated?: boolean;
  isSeller?: boolean;
  isBuyer?: boolean;
  hasCompany?: boolean;
  redirectUrl?: string | null;
}

/**
 * Determines whether a user possesses an active/established seller account.
 * When true, buyer-oriented sourcing request prompts ("Post Sourcing Request")
 * should be removed in favor of direct seller workspace navigation.
 */
export function isEstablishedSellerAccount(
  payload?: SellerStatusPayload | null,
  userRole?: string | null
): boolean {
  const role = userRole?.toUpperCase();
  if (role === "SELLER" || role === "SUPPLIER" || role === "EXPORTER" || role === "WHOLESALER") {
    return true;
  }
  if (!payload) return false;
  return Boolean(payload.hasCompany || payload.isSeller);
}
