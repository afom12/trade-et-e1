# Admin package marketplace sections

`GET /api/admin/new-pkgcontroller/marketplaces` requires `PACKAGE_VIEW` and returns
`{ marketplaces }`, including each section's plans and subscription counts.

`POST /api/admin/new-pkgcontroller/marketplaces` requires `PACKAGE_MANAGE` and accepts
`{ name, slug, description }`. Returns `{ marketplace }` with status 201. Slugs use
lowercase letters, numbers, and hyphens; standard card slugs are reserved on initial
creation. Invalid input returns 400; duplicate slugs return 409.

`PATCH /api/admin/new-pkgcontroller/marketplaces` requires `PACKAGE_MANAGE` and accepts
`{ id?: string, slug?: string, name?: string, description?: string }`. Allows editing
the display name and description of any marketplace section (both standard cards like
All Access and custom dynamic marketplaces). Returns `{ marketplace }`.

`DELETE /api/admin/new-pkgcontroller/marketplaces` requires `PACKAGE_MANAGE` and accepts
`?id=...` or `?slug=...`. Deleting unlinks and safely archives any assigned plans without deleting
historical subscriptions or payment records. Returns `{ success: true }`.

Package POST/PATCH accept optional nullable `catalogMarketplaceId`. A non-null ID
must reference an existing section. Standard plan slugs cannot be assigned to a
custom section. Omitting the field on PATCH preserves membership. The custom
legacy package query excludes plans assigned to sections to avoid duplicate cards.
The Package Editor dynamically displays all created custom marketplaces in the
included marketplace checkbox list alongside the standard platforms.

Package POST/PATCH preserve validated `services` and `maxListings`, including for
standard plan slugs. Services must contain at least one supported, non-duplicate
code. Admin and public catalog reads return stored values; new subscription
requests snapshot them without overriding them with pricing-template defaults.
