export type PackageAudience = "BUYER" | "SELLER";

type PackageCatalogContextInput = {
  requestedAudience?: PackageAudience;
  hasBuyerWorkspace: boolean;
  hasSellerWorkspace: boolean;
};

/**
 * Resolves the package audience for the signed-in workspace.
 *
 * A single-role account always receives its own catalog, even if a stale link
 * contains the other audience. Multi-role accounts may preserve the explicit
 * audience supplied by the active dashboard or page.
 */
export function resolvePackageAudience({
  requestedAudience,
  hasBuyerWorkspace,
  hasSellerWorkspace,
}: PackageCatalogContextInput): PackageAudience {
  if (hasBuyerWorkspace && !hasSellerWorkspace) return "BUYER";
  if (hasSellerWorkspace && !hasBuyerWorkspace) return "SELLER";
  return requestedAudience ?? "BUYER";
}
