-- Seller post allowance ledger (2026-10-14).
--
-- Post limits count the slots used during the current package term, not the
-- posts that are live right now. Each post that uses a slot writes one row
-- here. Rows are never deleted and have no foreign keys, so deleting or
-- archiving a post does not give its slot back.
--
-- Additive only: one new table, two indexes and one INSERT backfill. No
-- existing table, column or row is changed or removed.
--
-- Data impact: one BACKFILL row per existing seller post (b2b_products and
-- local_products rows with a companyId), dated with the post's createdAt.
-- Posts made during a company's current package term therefore keep counting
-- against it. Older posts fall before the term and do not count.

-- CreateTable
CREATE TABLE "seller_post_usage" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "marketplace" TEXT NOT NULL,
    "productType" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "seller_post_usage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "seller_post_usage_companyId_marketplace_createdAt_idx" ON "seller_post_usage"("companyId", "marketplace", "createdAt");

-- CreateIndex
CREATE INDEX "seller_post_usage_productId_createdAt_idx" ON "seller_post_usage"("productId", "createdAt");

-- Backfill: International / Africa / Global posts. Legacy posts with no
-- recorded marketplace count as International B2B.
INSERT INTO "seller_post_usage" ("id", "companyId", "marketplace", "productType", "productId", "action", "userId", "createdAt")
SELECT
    'bf_' || md5('B2B:' || p."id"),
    p."companyId",
    CASE
        WHEN 'AFRICA_B2B' = ANY (p."marketplaces") THEN 'AFRICA_B2B'
        WHEN 'GLOBAL_MARKET' = ANY (p."marketplaces") THEN 'GLOBAL_MARKET'
        ELSE 'INTERNATIONAL_B2B'
    END,
    'B2B',
    p."id",
    'BACKFILL',
    p."userId",
    p."createdAt"
FROM "b2b_products" p
WHERE p."companyId" IS NOT NULL;

-- Backfill: Local B2B wholesale listings and Local Market retail ads.
INSERT INTO "seller_post_usage" ("id", "companyId", "marketplace", "productType", "productId", "action", "userId", "createdAt")
SELECT
    'bf_' || md5('LOCAL:' || p."id"),
    p."companyId",
    CASE WHEN p."track" = 'B2C_RETAIL' THEN 'LOCAL_SHOP' ELSE 'LOCAL_B2B' END,
    'LOCAL',
    p."id",
    'BACKFILL',
    p."userId",
    p."createdAt"
FROM "local_products" p
WHERE p."companyId" IS NOT NULL;
