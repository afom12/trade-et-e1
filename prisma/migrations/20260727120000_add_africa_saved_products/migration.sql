-- AlterTable
ALTER TABLE "saved_products" ADD COLUMN "africaProductId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "saved_products_userId_africaProductId_key" ON "saved_products"("userId", "africaProductId");

-- AddForeignKey
ALTER TABLE "saved_products" ADD CONSTRAINT "saved_products_africaProductId_fkey" FOREIGN KEY ("africaProductId") REFERENCES "africa_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
