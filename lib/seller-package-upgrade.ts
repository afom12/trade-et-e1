export type SellerPackageCapabilities = {
  id: string;
  price: number | string | { toString(): string };
  maxRequests?: number | null;
  maxListings?: number | null;
  maxTeamMembers?: number | null;
  featuredListings?: boolean;
  verifiedBadgeEligible?: boolean;
  leadAccess?: boolean;
  analyticsAccess?: boolean;
  prioritySupport?: boolean;
  marketplaceVisibility?: boolean;
  sellerCanPostProducts?: boolean;
  sellerCanMessage?: boolean;
  sellerCanViewProfiles?: boolean;
  sellerCanAccessSupplierContacts?: boolean;
  sellerCanReceiveInquiries?: boolean;
  sellerCanRespondDemands?: boolean;
  companyProfileVisibility?: boolean;
};

const BOOLEAN_CAPABILITIES = [
  "featuredListings", "verifiedBadgeEligible", "leadAccess", "analyticsAccess",
  "prioritySupport", "marketplaceVisibility", "sellerCanPostProducts",
  "sellerCanMessage", "sellerCanViewProfiles", "sellerCanAccessSupplierContacts",
  "sellerCanReceiveInquiries", "sellerCanRespondDemands", "companyProfileVisibility",
] as const;

const NUMERIC_CAPABILITIES = ["maxRequests", "maxListings", "maxTeamMembers"] as const;

/** Seller upgrades must cost more and may not remove purchased access. */
export function isValidSellerPackageUpgrade(
  current: SellerPackageCapabilities,
  target: SellerPackageCapabilities,
) {
  if (current.id === target.id || Number(target.price) <= Number(current.price)) return false;
  if (BOOLEAN_CAPABILITIES.some((key) => Boolean(current[key]) && !target[key])) return false;
  if (NUMERIC_CAPABILITIES.some((key) => (target[key] ?? 0) < (current[key] ?? 0))) return false;

  return (
    BOOLEAN_CAPABILITIES.some((key) => !current[key] && Boolean(target[key])) ||
    NUMERIC_CAPABILITIES.some((key) => (target[key] ?? 0) > (current[key] ?? 0))
  );
}
