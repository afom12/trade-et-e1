-- Additive-only audit storage for admin marketplace moves and copies.
CREATE TYPE "MarketplaceProductType" AS ENUM ('INTERNATIONAL_B2B', 'LOCAL_B2B', 'LOCAL_B2C', 'AFRICA');
CREATE TYPE "MarketplaceTransferMode" AS ENUM ('MOVE', 'COPY');
CREATE TYPE "MarketplaceTransferStatus" AS ENUM ('COMPLETED', 'FAILED');

CREATE TABLE "product_marketplace_transfers" (
    "id" TEXT NOT NULL,
    "mode" "MarketplaceTransferMode" NOT NULL,
    "sourceMarketplace" "MarketplaceProductType" NOT NULL,
    "sourceProductId" TEXT NOT NULL,
    "destinationMarketplace" "MarketplaceProductType" NOT NULL,
    "destinationProductId" TEXT NOT NULL,
    "status" "MarketplaceTransferStatus" NOT NULL DEFAULT 'COMPLETED',
    "createdByUserId" TEXT NOT NULL,
    "mappingSnapshot" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "product_marketplace_transfers_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "product_marketplace_transfers_sourceMarketplace_sourceProductId_idx"
ON "product_marketplace_transfers"("sourceMarketplace", "sourceProductId");

CREATE INDEX "product_marketplace_transfers_destinationMarketplace_destinationProductId_idx"
ON "product_marketplace_transfers"("destinationMarketplace", "destinationProductId");

CREATE INDEX "product_marketplace_transfers_status_createdAt_idx"
ON "product_marketplace_transfers"("status", "createdAt");
