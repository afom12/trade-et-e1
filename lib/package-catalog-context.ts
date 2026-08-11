export type PackageAudience = "BUYER" | "SELLER";

type PackageCatalogContextInput = {
  requestedAudience?: PackageAudience;
  hasBuyerWorkspace: boolean;
  hasSellerWorkspace: boolean;
  /** Feature-gated marketplace actions must be able to open the catalog that sells that feature. */
  preserveRequestedAudience?: boolean;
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
  preserveRequestedAudience = false,
}: PackageCatalogContextInput): PackageAudience {
  if (preserveRequestedAudience && requestedAudience) return requestedAudience;
  if (hasBuyerWorkspace && !hasSellerWorkspace) return "BUYER";
  if (hasSellerWorkspace && !hasBuyerWorkspace) return "SELLER";
  return requestedAudience ?? "BUYER";
}
