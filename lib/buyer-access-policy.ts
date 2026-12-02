/**
 * Buyer monetization is retired. These values are the single source of truth
 * for buyer capabilities and purchase availability.
 */
export const FREE_BUYER_ACCESS = Object.freeze({
  canPostRequests: true,
  canSaveProducts: true,
  canViewSupplierProfiles: true,
  canUnlockSupplierContacts: true,
  selfServeUnlock: true,
  canMessageSuppliers: true,
});

export const BUYER_PACKAGE_PURCHASES_ENABLED = false;

export function canPurchasePackageAudience(audience: "BUYER" | "SELLER") {
  return audience === "SELLER";
}
