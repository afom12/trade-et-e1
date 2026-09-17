# Prisma migration-history reconciliation — 2026-08-11

## Migration safety guard

Run `npm run db:migrations:check` before reviewing or applying migrations. The
check rejects migrations containing table, column, schema, or database drops,
truncation, or bulk deletion.

Migration `20260228200050_beter_auth` predates the current data-preservation
policy and contains a `DROP TABLE "Product"`. It remains byte-for-byte intact
because changing an applied Prisma migration creates checksum drift. It is the
only allowlisted legacy exception. Before bootstrapping from the full migration
history, confirm that the legacy table contains no required data; otherwise use
the reconciliation procedure below instead of replaying that migration.

## Situation

The deployed Neon schema and repository migration history diverged after two
schema changes were applied outside the recorded local sequence.

## Reconciliation performed

- Restored `20260806120000_add_b2b_product_show_in_latest` from repository
  history. Its physical `showInLatest` column, default, and index already
  existed and its migration was already recorded by Prisma.
- Converted `20260807180000_add_b2b_product_is_latest` into a documented no-op
  alias and marked it applied. The Prisma field `isLatest` maps to the existing
  physical `showInLatest` column, so creating another column would be wrong.
- Verified all three `priceAmount` columns as nullable `DECIMAL(12,2)`, verified
  their indexes, and confirmed zero missing backfills among 4,504 numeric-price
  rows before marking `20260810120000_add_product_price_amount` applied.
- Applied `20260811170000_add_seller_supplier_contact_access` normally through
  `prisma migrate deploy`.

## Result

`prisma migrate status` reports the database schema up to date with 39 local
migrations. The new seller-contact flag was added as `NOT NULL DEFAULT false`;
all 16 existing packages remained disabled, so migration deployment did not
change entitlement behavior.

Do not recreate an `isLatest` physical database column. Future deployments must
retain both the restored production migration and the documented no-op alias.
