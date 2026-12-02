CREATE TABLE "africa_products" (
    "id" TEXT NOT NULL,
    "legacyId" TEXT,
    "title" TEXT NOT NULL,
    "price" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "flag" TEXT,
    "image" TEXT NOT NULL,
    "seller" TEXT NOT NULL,
    "productUrl" TEXT,
    "moq" TEXT,
    "description" TEXT,
    "status" "LocalProductStatus" NOT NULL DEFAULT 'APPROVED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "africa_products_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "africa_products_legacyId_key" ON "africa_products"("legacyId");
CREATE INDEX "africa_products_status_createdAt_idx" ON "africa_products"("status", "createdAt");
CREATE INDEX "africa_products_category_status_idx" ON "africa_products"("category", "status");
CREATE INDEX "africa_products_countryCode_status_idx" ON "africa_products"("countryCode", "status");
