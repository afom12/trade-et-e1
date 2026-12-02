# B2B & Local Products Schema Architecture

## Overview
This document describes the PostgreSQL database schema for B2B Products (`b2b_products`) and Local Marketplace Products (`local_products`).

## Entities & Models

### 1. B2bProduct (`b2b_products`)
Stores international export/import listings, bulk commodities, RFQs, and leasing items.

- **Primary Key**: `id` (CUID String)
- **Legacy Key**: `legacyId` (unique `BIGINT`, preserving timestamp-sized IDs from the JSON catalog)
- **Attributes**: `productName`, `description`, `quality`, `transaction` (`SELLER_LISTING`, `BUYER_RFQ`, `LEASING`), `categoryId`, `price`, `currency`, `quantity`, `destination`, `location`, `image`, `paymentTerm`, `contact`, `email`, `isVerified`, `isFeatured`, `isLatest`, `packageTier`, `status` (`DRAFT`, `PENDING`, `APPROVED`, `REJECTED`, `ARCHIVED`).
- **Relations**:
  - `user`: Foreign key `userId` -> `user(id)`
  - `company`: Foreign key `companyId` -> `Company(id)`
- **Indexes**:
  - `(status, createdAt)`
  - `(categoryId, status)`
  - `(isFeatured, status)`
  - `(isLatest, status)`

### 2. LocalProduct (`local_products`)
Stores local Ethiopian domestic retail and wholesale items.

- **Primary Key**: `id` (CUID String)
- **Attributes**: `title`, `subtitle`, `description`, `track` (`B2C_RETAIL`, `B2B_WHOLESALE`), `category`, `district`, `city`, `region`, `condition`, `price`, `currency`, `moq`, `unit`, `image`, `images`, `contact`, `email`, `sellerCompany`, `isVerified`, `status`.
- `image` is the primary catalog cover. `images` is a JSON array containing up to eight validated image URLs, ordered with the cover first. This reuses the existing additive gallery field and requires no migration.
- **Relations**:
  - `user`: Foreign key `userId` -> `user(id)`
  - `company`: Foreign key `companyId` -> `Company(id)`

### 3. AfricaProduct (`africa_products`)

Stores approved products imported from the Africa marketplace sync workflow.
The unique `legacyId` preserves the importer identifier, while category,
country, seller, source URL, pricing, and image metadata are stored directly in
PostgreSQL.

## Runtime source-of-truth policy

Neon PostgreSQL is the only runtime product store. Product APIs return an error
when the database is unavailable; they never read from or write to repository
JSON files. JSON catalogs under `/files` are seed inputs only.

Application runtime uses the pooled `DATABASE_URL`. Prisma CLI and migrations
use the direct `DIRECT_URL` configured in `prisma.config.ts`.

## Query performance

- Public feeds use stable cursor pagination ordered by `createdAt DESC, id DESC`.
- The default page contains 30 products; APIs reject limits above 40.
- Listing queries use explicit Prisma `select` projections to minimize database
  and network payload.
- `pg_trgm` GIN indexes accelerate case-insensitive substring searches.
- Composite B-tree indexes match approved/category feeds ordered newest-first.
- Public first-page responses use a 30-second shared-cache lifetime with
  stale-while-revalidate; filtered/cursor responses use a shorter 10-second
  shared-cache lifetime.

## Catalog seeding

Run `npm run db:seed:b2b` to import the B2B JSON catalog and
`npm run db:seed:local` to import the local JSON catalog. Both commands use
`DIRECT_URL` when configured and skip products whose legacy IDs already exist.
Run `npm run db:seed:africa` to import the historical Africa JSON catalog.
## Latest-product flags

`B2bProduct`, `LocalProduct`, and `AfricaProduct` each store an indexed `isLatest` field mapped to `showInLatest`. The Local/Africa addition is data-preserving: existing records default to `false` and can subsequently be selected by an administrator.

## Post marketplaces (`marketplaces` column, 2026-10-14)

`B2bProduct.marketplaces` and `LocalProduct.marketplaces` are `TEXT[] NOT NULL DEFAULT '{}'`. Each one records the Package Manager marketplace(s) a seller post was made for:

| Table | Values | Empty array (legacy) |
| --- | --- | --- |
| `b2b_products` | `INTERNATIONAL_B2B`, `AFRICA_B2B`, `GLOBAL_MARKET` | Counts as International B2B, and shows on Africa/Global as before while the company has a package there |
| `local_products` | `LOCAL_B2B` (wholesale), `LOCAL_SHOP` (retail) | Follows `track` |

These columns drive the per-marketplace post limits (see `docs/prd/entitlement-enforcement-spec.md`) and public visibility:

- International B2B listing pages exclude posts made only for Africa or Global.
- The Africa and Global seller feeds include only posts made for them (plus legacy posts).
- Product detail pages look up by id and are unchanged.

**Migration and data impact.** The columns were added by `20261013120000_product_post_marketplaces`, which was applied to the shared database on 2026-10-13. Its file was never committed, and the empty folder made `prisma migrate status/deploy` fail with `P3015`. On 2026-10-14 the folder was given an idempotent `ADD COLUMN IF NOT EXISTS` file that reproduces the applied columns exactly. This file is a no-op on the shared database and creates the columns on a fresh one. Its checksum differs from the lost original, which Prisma only reports in `migrate dev`; `migrate deploy`/`status` are unaffected. Never run `migrate dev`/`reset` against this database.

Existing rows were not changed: all 859 `b2b_products` and 4,389 `local_products` rows keep the empty array. No index was added. Posting queries filter by `companyId` first, which is already indexed.

## Seller post usage ledger (`seller_post_usage`, 2026-10-14)

Post limits are spent, not borrowed. Every seller post that uses a slot writes one row. Rows are append-only and have no foreign keys, so deleting or archiving a post never gives its slot back.

| Column | Meaning |
| --- | --- |
| `companyId` | The seller company |
| `marketplace` | `INTERNATIONAL_B2B`, `AFRICA_B2B`, `GLOBAL_MARKET`, `LOCAL_B2B` or `LOCAL_SHOP` |
| `productType` / `productId` | `B2B` (`b2b_products`) or `LOCAL` (`local_products`), and the post id. The id is kept even after the post is deleted |
| `action` | `CREATE`, `RESTORE` (restoring a post whose slot fell before the current term) or `BACKFILL` |
| `createdAt` | When the slot was used |

Indexes: `(companyId, marketplace, createdAt)` for usage counts, and `(productId, createdAt)` for restore checks.

**Usage rule.** A marketplace's usage is the number of ledger rows since the earliest start date of its live packages (`lib/marketplace-posting-access.ts`). It is counted under the per-company, per-marketplace posting lock in the same transaction as the post.

**Writers.** Rows are written by:

- `/api/company/b2b-products` and `/api/company/local-products` (create and restore)
- `/api/marketplace/local/post` (create)
- `/api/marketplace/local/my-ads` (republish)

Admin-created products are not seller posts and write no rows.

**Migration and data impact.** Migration `20261014120000_seller_post_usage_ledger` is additive: one table, two indexes and an INSERT backfill. It was applied to the shared database on 2026-10-14 with `migrate deploy`. The backfill added one `BACKFILL` row per existing seller post (44 rows: 42 B2B, 2 local), dated with the post's `createdAt`, so posts made during a current term keep counting. No existing row was changed or removed.
