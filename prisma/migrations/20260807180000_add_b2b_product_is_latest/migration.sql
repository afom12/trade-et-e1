-- AlterTable
ALTER TABLE "b2b_products" ADD COLUMN "isLatest" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "b2b_products_isLatest_status_idx" ON "b2b_products"("isLatest", "status");
