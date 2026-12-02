-- The source B2B catalog uses timestamp-sized numeric IDs that exceed INTEGER.
-- The table is empty when this migration is introduced, so no existing values
-- require conversion or backfilling.
ALTER TABLE "b2b_products"
ALTER COLUMN "legacyId" TYPE BIGINT;
