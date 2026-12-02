# Aviation Hub Schema

Migration: `prisma/migrations/20261009120000_add_aviation_hub`

## Data impact note
- **Additive only.** Creates the enums `AviationRequestType`,
  `AviationSubmissionStatus` and `AviationListingStatus`, the tables
  `aviation_submissions` and `aviation_listings`, their indexes, and two
  `ON DELETE SET NULL` foreign keys between them.
- No existing table, column or row is changed or removed. The SQL is
  idempotent (`IF NOT EXISTS` guards).
- Applied to the development database on 2026-10-09 with
  `prisma migrate deploy`.

## ERD notes
```
AviationListing 1 ──< AviationSubmission      (listingId: enquiries about a listing)
AviationSubmission 1 ── 0..1 AviationListing  (sourceSubmissionId @unique: listing published from a "List offer")
```

### `aviation_submissions` (`AviationSubmission`)
Every public form submission. It is never published directly.
- `requestType`: `REQUIREMENT | LISTING | ENQUIRY`.
- Contact and requirement fields: `nameCompany`, `country`, `email`, `phone`,
  `aircraftOrService`, `dealType`, `budgetRange?`, `requiredDate? (DATE)`,
  `message?`.
- `documentUrls[]` and `documentNames[]`: parallel arrays of stored files.
- `status`: `PENDING` (default) `| APPROVED | REJECTED | CLOSED`.
  `reviewedAt` and `reviewedById` are set when the status changes.
- Email audit: `adminEmailSentAt`, `confirmationEmailSentAt`,
  `emailDeliveryError`.

### `aviation_listings` (`AviationListing`)
Admin-curated public listings.
- `category`: slug (`sale`, `lease`, `acmi`, `charter`, `cargo`, `parts`,
  `training`, `partnerships`).
- `country`: canonical name from `AVIATION_COUNTRIES`.
- `dealType`, `priceLabel?` (null renders "On request"), `imageUrl?`,
  `summary?`.
- `status`: `PENDING` (default) `| APPROVED | REJECTED | ARCHIVED`. **Only
  `APPROVED` rows are publicly readable.** This is enforced in
  `buildAviationListingWhere`.
- Owner contact is **not** stored on the listing. It stays on the source
  submission, and public queries use `publicAviationListingSelect`, which never
  touches it.

Indexes: `(status, category)`, `(status, country)`, `createdAt` on listings;
`status`, `requestType`, `createdAt`, `listingId` on submissions.

## Client cache marker
`lib/prisma.ts` `PRISMA_SCHEMA_VERSION` = `2026-10-09-add-aviation-hub`. The
reuse guard checks for the `aviationSubmission` delegate.
