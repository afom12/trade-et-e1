-- Africa Trade listing layer (2026-11-20)
--
-- Data impact: ADDITIVE ONLY. One new enum type, nullable columns, one
-- defaulted column ("images" = '[]', "incoterms" = '{}'), two indexes and two
-- ON DELETE SET NULL foreign keys. No existing column, row or constraint is
-- altered or removed. Existing AfricaProduct rows and leads are untouched and
-- read exactly as before (every new field is null/empty = "not stated").
--
-- Lock profile: ALTER TABLE ... ADD COLUMN with a constant default is a
-- metadata-only change on PostgreSQL 11+. The two CREATE INDEX statements take
-- a short SHARE lock on "leads" / "africa_products"; both tables are small.
--
-- Rollback (only if ever required, and only after confirming no new data is
-- stored in these columns): drop the two foreign keys, the two indexes, the
-- added columns and the "AfricaAvailability" type. Rollback is deliberately not
-- scripted here because it is destructive.

[dotenv@17.3.1] injecting env (17) from .env.test -- tip: ⚡️ secrets for agents: https://dotenvx.com/as2
-- CreateEnum
CREATE TYPE "AfricaAvailability" AS ENUM ('IN_STOCK', 'MADE_TO_ORDER', 'SEASONAL', 'OUT_OF_STOCK');

-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "africaProductId" TEXT,
ADD COLUMN     "destinationCountry" VARCHAR(2),
ADD COLUMN     "incoterm" VARCHAR(8),
ADD COLUMN     "marketplace" VARCHAR(32),
ADD COLUMN     "quantityUnit" VARCHAR(40);

-- AlterTable
ALTER TABLE "africa_products" ADD COLUMN     "availability" "AfricaAvailability",
ADD COLUMN     "certifications" JSONB,
ADD COLUMN     "companyId" TEXT,
ADD COLUMN     "currency" VARCHAR(3),
ADD COLUMN     "hsCode" VARCHAR(12),
ADD COLUMN     "images" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "incoterms" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "leadTimeDays" INTEGER,
ADD COLUMN     "loadingPort" VARCHAR(120),
ADD COLUMN     "packaging" VARCHAR(500),
ADD COLUMN     "priceTiers" JSONB,
ADD COLUMN     "priceUnit" VARCHAR(40),
ADD COLUMN     "samplesAvailable" BOOLEAN,
ADD COLUMN     "supplyCapacity" VARCHAR(200);

-- CreateIndex
CREATE INDEX "leads_africaProductId_idx" ON "leads"("africaProductId");

-- CreateIndex
CREATE INDEX "africa_products_companyId_idx" ON "africa_products"("companyId");

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_africaProductId_fkey" FOREIGN KEY ("africaProductId") REFERENCES "africa_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "africa_products" ADD CONSTRAINT "africa_products_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

