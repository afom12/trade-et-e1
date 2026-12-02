export function resolveSupplierProfileVisibility({
  hasActiveBuyerGrant,
  sellerCanViewProfiles,
  sellerCanAccessSupplierContacts = false,
  buyerCanViewProfiles = false,
  isPublishedPublic = false,
}: {
  hasActiveBuyerGrant: boolean;
  sellerCanViewProfiles: boolean;
  sellerCanAccessSupplierContacts?: boolean;
  buyerCanViewProfiles?: boolean;
  /** Published storefront content is public; contacts remain gated separately. */
  isPublishedPublic?: boolean;
}) {
  return {
    contactUnlocked: hasActiveBuyerGrant || sellerCanAccessSupplierContacts,
    profileVisible:
      isPublishedPublic ||
      hasActiveBuyerGrant ||
      sellerCanViewProfiles ||
      sellerCanAccessSupplierContacts ||
      buyerCanViewProfiles,
  };
}
