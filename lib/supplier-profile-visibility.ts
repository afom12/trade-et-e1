export function resolveSupplierProfileVisibility({
  hasActiveBuyerGrant,
  sellerCanViewProfiles,
  buyerCanViewProfiles = false,
}: {
  hasActiveBuyerGrant: boolean;
  sellerCanViewProfiles: boolean;
  buyerCanViewProfiles?: boolean;
}) {
  return {
    contactUnlocked: hasActiveBuyerGrant,
    profileVisible:
      hasActiveBuyerGrant || sellerCanViewProfiles || buyerCanViewProfiles,
  };
}
