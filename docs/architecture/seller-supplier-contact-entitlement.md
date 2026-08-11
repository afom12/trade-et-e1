# Seller supplier-contact entitlement

## Schema and data impact

`ServicePackage.sellerCanAccessSupplierContacts` is a non-null boolean with a
default of `false`. Migration
`20260811170000_add_seller_supplier_contact_access` adds the column without
changing existing package behavior. Administrators must explicitly enable it
on selected seller packages.

No supplier grants, subscriptions, or contact records are rewritten. Buyer
`SupplierAccessGrant` history and quotas remain unchanged.

## Authorization

The supplier directory and company-profile APIs require an active company
membership and an active, unexpired seller subscription in the matching track
whose active package enables the field. Contacts are returned server-side only
after that check. Expiry or cancellation removes access immediately.

This first version is an all-verified-suppliers capability for the marketplace
track; it does not impose a per-supplier seller quota.
