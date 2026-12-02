CREATE TABLE "new_pkg_marketplaces" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "new_pkg_marketplaces_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "new_pkg_marketplaces_slug_key" ON "new_pkg_marketplaces"("slug");
ALTER TABLE "new_pkg_plans" ADD COLUMN "catalogMarketplaceId" TEXT;
CREATE INDEX "new_pkg_plans_catalogMarketplaceId_idx" ON "new_pkg_plans"("catalogMarketplaceId");
ALTER TABLE "new_pkg_plans" ADD CONSTRAINT "new_pkg_plans_catalogMarketplaceId_fkey" FOREIGN KEY ("catalogMarketplaceId") REFERENCES "new_pkg_marketplaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
