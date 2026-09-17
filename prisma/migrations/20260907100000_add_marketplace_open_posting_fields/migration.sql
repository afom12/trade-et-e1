-- Add additive fields to local_products for open consumer marketplace posting:
-- subcategory, sellerName, sellerPhone, viewCount, expiresAt, and compound index (userId, status).
-- All changes are strictly additive and non-destructive.

-- AlterTable
ALTER TABLE "local_products" ADD COLUMN "subcategory" TEXT;
ALTER TABLE "local_products" ADD COLUMN "sellerName" TEXT;
ALTER TABLE "local_products" ADD COLUMN "sellerPhone" TEXT;
ALTER TABLE "local_products" ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "local_products" ADD COLUMN "expiresAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "local_products_userId_status_idx" ON "local_products"("userId", "status");
