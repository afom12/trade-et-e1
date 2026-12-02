-- Add a numeric priceAmount shadow column to the three marketplace product
-- tables, alongside the existing free-text `price` column (left untouched
-- for display/back-compat — values like "5,200 ETB" or "Inquire Bulk
-- Quote" still live there). priceAmount is a best-effort parsed numeric
-- amount for future sort/filter use, NULL when no leading number could be
-- extracted from the text. Application write paths (see
-- lib/parse-price-amount.ts) populate it going forward; this migration
-- backfills existing rows the same way.

-- NOTE: the extraction pattern intentionally has NO capturing group.
-- Postgres's substring(text from pattern) returns the first parenthesized
-- subexpression's match instead of the overall match when the pattern
-- contains one — using "(\.[0-9]+)?" here previously returned only the
-- decimal fraction (e.g. ".16") instead of the full number, and NULL
-- whenever a price had no decimal part.

-- b2b_products
ALTER TABLE "b2b_products" ADD COLUMN "priceAmount" DECIMAL(12,2);
CREATE INDEX "b2b_products_priceAmount_idx" ON "b2b_products"("priceAmount");
UPDATE "b2b_products"
SET "priceAmount" = NULLIF(
  regexp_replace(substring(price from '[0-9][0-9,]*\.?[0-9]*'), ',', '', 'g'),
  ''
)::DECIMAL(12,2)
WHERE price IS NOT NULL AND price ~ '[0-9]';

-- local_products
ALTER TABLE "local_products" ADD COLUMN "priceAmount" DECIMAL(12,2);
CREATE INDEX "local_products_priceAmount_idx" ON "local_products"("priceAmount");
UPDATE "local_products"
SET "priceAmount" = NULLIF(
  regexp_replace(substring(price from '[0-9][0-9,]*\.?[0-9]*'), ',', '', 'g'),
  ''
)::DECIMAL(12,2)
WHERE price ~ '[0-9]';

-- africa_products
ALTER TABLE "africa_products" ADD COLUMN "priceAmount" DECIMAL(12,2);
CREATE INDEX "africa_products_priceAmount_idx" ON "africa_products"("priceAmount");
UPDATE "africa_products"
SET "priceAmount" = NULLIF(
  regexp_replace(substring(price from '[0-9][0-9,]*\.?[0-9]*'), ',', '', 'g'),
  ''
)::DECIMAL(12,2)
WHERE price ~ '[0-9]';
