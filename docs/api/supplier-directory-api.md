# Supplier directory API

## `GET /api/suppliers`

Returns the verified supplier directory for the requested marketplace track. Supplier identity and contact fields remain masked unless the authenticated buyer or seller has the required package entitlement.

Only companies whose status is exactly `VERIFIED` are eligible for customer-facing supplier lists and supplier-contact unlocks. Pending-verification, draft, and rejected companies remain private; a trust badge does not override this rule.

Query parameters:

- `track`: `international_b2b` (default) or `local_ecommerce`.
- `search`: optional company-name search text.

Successful responses use JSON with `suppliers`, entitlement flags, and the authenticated buyer's quota when available.

Ordering (since 2026-11-16): featured companies (`isTrustBadge`) first, then
newest. This matches the server-rendered `/marketplace/b2b/suppliers` page, so
the order does not change when a signed-in visitor's list refreshes.

When a supplier's identity is visible (`profileVisible: true`), each item also
carries its public storefront fields, the same ones shown on `/company/{id}`:
`logoUrl`, `tagline`, `countryCode` and `featured`. They are omitted when the
identity is withheld. `productCount` counts approved B2B and Local listings,
also on the server-rendered page (`getB2BMarketplaceSuppliers`).

Server failures always return a JSON response with HTTP `500`:

```json
{
  "error": "The supplier directory is temporarily unavailable. Please try again."
}
```

The supplier directory UI also treats empty or malformed responses as recoverable load failures. It displays an error notification instead of raising a client-side JSON parsing exception.
