# Package marketplace stale client

If Package Manager reports `Unknown argument catalogMarketplaceId`, the running
Prisma client predates the marketplace-section schema. This differs from a
missing database-column error.

Generate the client with `npx prisma generate` and keep `PRISMA_SCHEMA_VERSION`
in `lib/prisma.ts` aligned with schema changes. Development hot reload compares
this marker and checks for the `newPkgMarketplace` delegate before reusing the
global client. A changed marker creates a fresh client on the next reload.
Restart the development server if its generated modules remain stale.

If Package Manager reports `Cannot read properties of undefined (reading
'findMany')`, the generated client in `app/generated/prisma` (gitignored) has
no `NewPkg*` models, for example after a checkout or pull without
regeneration. Check that `app/generated/prisma/models/NewPkgPlan.ts` exists;
if it does not, run `npx prisma generate`, bump `PRISMA_SCHEMA_VERSION`, and
reload the page.

If seller workspace or post-product reports `Cannot read properties of undefined (reading 'count')`
or fails on `sellerPostUsage`, the Prisma client predates the `20261014120000_seller_post_usage_ledger`
migration. Run `npx prisma generate` to generate the `sellerPostUsage` delegate into `app/generated/prisma`,
ensure `lib/prisma.ts` validates `sellerPostUsage` on the client, and restart the dev server if the
running process remains stale.

Production deployments must generate the client and restart application
processes. Apply the reviewed additive migration through `DIRECT_URL` if it is
still pending; do not reset the database.
