-- AlterTable
ALTER TABLE "b2b_products" ADD COLUMN IF NOT EXISTS "showInLatest" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "b2b_products_showInLatest_status_idx" ON "b2b_products"("showInLatest", "status");
