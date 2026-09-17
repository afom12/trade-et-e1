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
