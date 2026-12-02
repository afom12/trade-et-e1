# Customer-Facing Trust Claims

What the public site may and may not promise. Customers decide whether to pay
based on these statements, so each one must be true today.

## Rules

- **No escrow promises.** The platform has no escrow service. Pages must not
  say payments are "escrow protected", "held in escrow" or similar. Describe
  what actually happens: Chapa or card checkout, and agreeing terms with the
  supplier before paying.
- **No invented numbers.** Counts of companies, products, buyers, countries or
  "online now" users come from the database or are not shown. The B2B
  marketplace summary card (`getB2BMarketplaceStats` in
  `lib/b2b-marketplace-data.ts`) shows real counts of products, suppliers and
  open buying requests, and hides itself if the counts cannot be loaded.
- **No borrowed brands.** Third-party company names and logos are not shown as
  partners, suppliers or verified manufacturers unless an agreement exists.
  The partner row uses only the approved images in `public/Partners/`.
- **Verified means verified.** "Verified" badges appear only where the data
  carries a verification status. Africa product pages say "Pan-African
  Supplier" because their data has no verification field.
- **No fake activity.** Inboxes, matches and success messages reflect real
  records. A form that does not send anything must not report that it did.
- **No dead ends labelled "coming soon"** on customer screens. Either the
  feature works, or the screen points to what the customer can do instead
  (for example, "Online checkout not available yet. To order, open a product
  and contact its supplier.").

## Enforcement

`unit/trust-claims.test.ts` scans the customer-facing source tree (`app/(main)`,
`app/(auth)`, `app/(userDashboard)`, `features`, `components`) and fails on the
banned phrases above. Add a pattern there when a new kind of claim is removed.

## Known remaining items

- Listing forms still offer "Escrow" / "LC / Escrow" as a payment term that
  sellers can pick. Existing listings store that value, so it needs a data-safe
  migration plan before the option changes.
- `features/marketplaces/components/b2b-product-detail-client.tsx` contains
  hardcoded sample products used as fallbacks.
- The legacy package catalog (`app/api/packages/route.ts`) advertises
  "100,000+ reach" for product promotion.
