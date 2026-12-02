-- CreateEnum
CREATE TYPE "PackageTrack" AS ENUM ('INTERNATIONAL_B2B', 'LOCAL_B2B');

-- AlterTable: add track with a temporary default so existing rows (all
-- currently International B2B packages) backfill cleanly, then drop the
-- default so future inserts must specify it explicitly.
ALTER TABLE "service_packages" ADD COLUMN "track" "PackageTrack" NOT NULL DEFAULT 'INTERNATIONAL_B2B';
ALTER TABLE "service_packages" ALTER COLUMN "track" DROP DEFAULT;

-- AlterTable
ALTER TABLE "user_subscriptions" ADD COLUMN "companyId" TEXT;

-- AlterTable
ALTER TABLE "leads" ADD COLUMN "requesterCompanyId" TEXT,
ADD COLUMN "targetCompanyId" TEXT,
ADD COLUMN "b2bProductId" TEXT,
ADD COLUMN "localProductId" TEXT;

-- CreateIndex
CREATE INDEX "service_packages_track_isActive_idx" ON "service_packages"("track", "isActive");

-- CreateIndex
CREATE INDEX "user_subscriptions_companyId_status_idx" ON "user_subscriptions"("companyId", "status");

-- CreateIndex
CREATE INDEX "leads_requesterCompanyId_idx" ON "leads"("requesterCompanyId");

-- CreateIndex
CREATE INDEX "leads_targetCompanyId_status_idx" ON "leads"("targetCompanyId", "status");

-- CreateIndex
CREATE INDEX "leads_b2bProductId_idx" ON "leads"("b2bProductId");

-- CreateIndex
CREATE INDEX "leads_localProductId_idx" ON "leads"("localProductId");

-- AddForeignKey
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_requesterCompanyId_fkey" FOREIGN KEY ("requesterCompanyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_targetCompanyId_fkey" FOREIGN KEY ("targetCompanyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_b2bProductId_fkey" FOREIGN KEY ("b2bProductId") REFERENCES "b2b_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_localProductId_fkey" FOREIGN KEY ("localProductId") REFERENCES "local_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
