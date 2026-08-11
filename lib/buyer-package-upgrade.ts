export const BUYER_PACKAGE_FEATURES = [
  "buyerCanViewSupplierProfiles",
  "buyerCanUnlockSupplierContacts",
  "buyerCanMessageSuppliers",
] as const;

export type BuyerPackageFeature = (typeof BUYER_PACKAGE_FEATURES)[number];
export const SELLER_SUPPLIER_FEATURES = [
  "sellerCanViewProfiles",
  "sellerCanAccessSupplierContacts",
] as const;
export type SellerSupplierFeature = (typeof SELLER_SUPPLIER_FEATURES)[number];
export type PackageRecommendationFeature = BuyerPackageFeature | SellerSupplierFeature;

export type BuyerPackageCapabilities = {
  id: string;
  price: number | string | { toString(): string };
  maxRequests?: number | null;
  buyerMaxRfqs?: number | null;
  buyerMaxSavedProducts?: number | null;
  buyerCanPostRequests?: boolean;
  buyerCanSaveProducts?: boolean;
  buyerCanViewSupplierProfiles?: boolean;
  buyerCanUnlockSupplierContacts?: boolean;
  buyerSelfServeUnlock?: boolean;
  buyerCanMessageSuppliers?: boolean;
  sellerCanViewProfiles?: boolean;
  sellerCanAccessSupplierContacts?: boolean;
};

const BOOLEAN_CAPABILITIES = [
  "buyerCanPostRequests",
  "buyerCanSaveProducts",
  "buyerCanViewSupplierProfiles",
  "buyerCanUnlockSupplierContacts",
  "buyerSelfServeUnlock",
  "buyerCanMessageSuppliers",
] as const;

const NUMERIC_CAPABILITIES = ["maxRequests", "buyerMaxRfqs", "buyerMaxSavedProducts"] as const;

export function packageIncludesBuyerFeature(
  pkg: BuyerPackageCapabilities,
  feature: BuyerPackageFeature
) {
  return Boolean(pkg[feature]);
}

export function packageIncludesRecommendationFeature(
  pkg: BuyerPackageCapabilities,
  feature: PackageRecommendationFeature
) {
  return Boolean(pkg[feature]);
}

/** A replacement may add access or allowance, but may never remove either. */
export function isValidBuyerPackageUpgrade(
  current: BuyerPackageCapabilities,
  target: BuyerPackageCapabilities
) {
  if (current.id === target.id) return false;
  // Package tiers are commercially ordered by price. A buyer who already paid
  // for a package must never be sent to an equal- or lower-priced replacement,
  // even if that replacement happens to expose a different feature.
  if (Number(target.price) <= Number(current.price)) return false;

  const removesBooleanCapability = BOOLEAN_CAPABILITIES.some(
    (key) => Boolean(current[key]) && !target[key]
  );
  if (removesBooleanCapability) return false;

  const reducesAllowance = NUMERIC_CAPABILITIES.some(
    (key) => (target[key] ?? 0) < (current[key] ?? 0)
  );
  if (reducesAllowance) return false;

  return (
    BOOLEAN_CAPABILITIES.some((key) => !current[key] && Boolean(target[key])) ||
    NUMERIC_CAPABILITIES.some((key) => (target[key] ?? 0) > (current[key] ?? 0))
  );
}

export function recommendPackageForFeature<T extends BuyerPackageCapabilities>(
  packages: T[],
  feature: PackageRecommendationFeature
): T | null {
  return packages
    .filter((pkg) => packageIncludesRecommendationFeature(pkg, feature))
    .sort((a, b) => Number(a.price) - Number(b.price))[0] ?? null;
}

export function recommendBuyerPackage<T extends BuyerPackageCapabilities>(
  packages: T[],
  feature: BuyerPackageFeature,
  current?: BuyerPackageCapabilities | null
): T | null {
  return packages
    .filter((pkg) => packageIncludesBuyerFeature(pkg, feature))
    .filter((pkg) => !current || isValidBuyerPackageUpgrade(current, pkg))
    .sort((a, b) => Number(a.price) - Number(b.price))[0] ?? null;
}

export function shouldPresentCurrentPackageInsteadOfUpgrade({
  status,
  currentPackageIncludesFeature,
  forceUpgrade,
}: {
  status: "ACTIVE" | "PENDING";
  currentPackageIncludesFeature: boolean;
  forceUpgrade: boolean;
}) {
  return status === "PENDING" || (!forceUpgrade && currentPackageIncludesFeature);
}
