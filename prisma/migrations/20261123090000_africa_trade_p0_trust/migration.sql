-- Africa Trade P0 (trust and reliability), 2026-11-23.
-- Additive and default-only: no data is changed or deleted.
--   * listing_reports: buyers report fraudulent or wrong listings (audit P0).
--   * NotificationType.LISTING_REPORT for the admin alert.
--   * africa_products.status now defaults to PENDING (audit DB3); every
--     existing writer already sets the status explicitly.
--   * company_reviews: no "verified buyer" or 5-star default (audit DB2), and
--     a 1-5 rating check. The check is NOT VALID so existing rows are not
--     re-validated (it still applies to every new or updated row).

-- CreateEnum
CREATE TYPE "ListingReportReason" AS ENUM ('SCAM_OR_FRAUD', 'MISLEADING_INFORMATION', 'PROHIBITED_ITEM', 'WRONG_PRICE_OR_DETAILS', 'DUPLICATE_LISTING', 'OTHER');

-- CreateEnum
CREATE TYPE "ListingReportStatus" AS ENUM ('OPEN', 'ACTION_TAKEN', 'DISMISSED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'LISTING_REPORT';

-- AlterTable
ALTER TABLE "africa_products" ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "company_reviews" ALTER COLUMN "rating" DROP DEFAULT,
ALTER COLUMN "isVerifiedBuyer" SET DEFAULT false;

-- CreateTable
CREATE TABLE "listing_reports" (
    "id" TEXT NOT NULL,
    "reporterUserId" TEXT,
    "africaProductId" TEXT,
    "b2bProductId" TEXT,
    "reason" "ListingReportReason" NOT NULL,
    "details" VARCHAR(1000),
    "status" "ListingReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionNote" VARCHAR(1000),
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listing_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "listing_reports_status_createdAt_idx" ON "listing_reports"("status", "createdAt");

-- CreateIndex
CREATE INDEX "listing_reports_africaProductId_idx" ON "listing_reports"("africaProductId");

-- CreateIndex
CREATE INDEX "listing_reports_b2bProductId_idx" ON "listing_reports"("b2bProductId");

-- CreateIndex
CREATE UNIQUE INDEX "listing_reports_reporterUserId_africaProductId_key" ON "listing_reports"("reporterUserId", "africaProductId");

-- CreateIndex
CREATE UNIQUE INDEX "listing_reports_reporterUserId_b2bProductId_key" ON "listing_reports"("reporterUserId", "b2bProductId");

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_reporterUserId_fkey" FOREIGN KEY ("reporterUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_africaProductId_fkey" FOREIGN KEY ("africaProductId") REFERENCES "africa_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_b2bProductId_fkey" FOREIGN KEY ("b2bProductId") REFERENCES "b2b_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Exactly one listing per report.
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_one_listing_check"
  CHECK (("africaProductId" IS NULL) <> ("b2bProductId" IS NULL));

-- Ratings are 1-5 (the API already clamps; this protects every other writer).
ALTER TABLE "company_reviews" ADD CONSTRAINT "company_reviews_rating_range_check"
  CHECK ("rating" BETWEEN 1 AND 5) NOT VALID;
