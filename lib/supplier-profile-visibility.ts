export function resolveSupplierProfileVisibility({
  hasActiveBuyerGrant,
  sellerCanViewProfiles,
  sellerCanAccessSupplierContacts = false,
  buyerCanViewProfiles = false,
}: {
  hasActiveBuyerGrant: boolean;
  sellerCanViewProfiles: boolean;
  sellerCanAccessSupplierContacts?: boolean;
  buyerCanViewProfiles?: boolean;
}) {
  return {
    contactUnlocked: hasActiveBuyerGrant || sellerCanAccessSupplierContacts,
    profileVisible:
      hasActiveBuyerGrant || sellerCanViewProfiles || sellerCanAccessSupplierContacts || buyerCanViewProfiles,
  };
}
