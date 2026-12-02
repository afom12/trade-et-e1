export type PackageAudience = "BUYER" | "SELLER";

export type PackageCatalogContextInput = {
  requestedAudience?: PackageAudience;
  hasBuyerWorkspace?: boolean;
  hasSellerWorkspace?: boolean;
  preserveRequestedAudience?: boolean;
};

/**
 * Resolves the package audience for the commercial package catalog.
 *
 * Buyer features are free and buyer packages have been retired.
 * Commercial packages available for purchase are exclusively for sellers.
 */
export function resolvePackageAudience(
  _input?: PackageCatalogContextInput
): PackageAudience {
  // Commercial packages are exclusively for sellers/companies to post products and access buyer leads.
  return "SELLER";
}
