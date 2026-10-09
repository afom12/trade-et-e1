-- Additive Aviation & Aircraft sector hub storage: public enquiry submissions
-- and admin-curated listings.
-- Data impact: creates three new enums and two new tables with indexes and
-- foreign keys between them only; no existing tables, columns or rows are
-- changed or removed.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AviationRequestType') THEN
    CREATE TYPE "AviationRequestType" AS ENUM ('REQUIREMENT', 'LISTING', 'ENQUIRY');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AviationSubmissionStatus') THEN
    CREATE TYPE "AviationSubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CLOSED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AviationListingStatus') THEN
    CREATE TYPE "AviationListingStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "aviation_submissions" (
  "id" TEXT NOT NULL,
  "requestType" "AviationRequestType" NOT NULL,
  "nameCompany" TEXT NOT NULL,
  "country" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "aircraftOrService" TEXT NOT NULL,
  "dealType" TEXT NOT NULL,
  "budgetRange" TEXT,
  "requiredDate" DATE,
  "message" TEXT,
  "documentUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "documentNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "listingId" TEXT,
  "status" "AviationSubmissionStatus" NOT NULL DEFAULT 'PENDING',
  "adminNotes" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "reviewedById" TEXT,
  "adminEmailSentAt" TIMESTAMP(3),
  "confirmationEmailSentAt" TIMESTAMP(3),
  "emailDeliveryError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "aviation_submissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "aviation_listings" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "country" TEXT NOT NULL,
  "dealType" TEXT NOT NULL,
  "priceLabel" TEXT,
  "imageUrl" TEXT,
  "summary" TEXT,
  "status" "AviationListingStatus" NOT NULL DEFAULT 'PENDING',
  "sourceSubmissionId" TEXT,
  "approvedAt" TIMESTAMP(3),
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "aviation_listings_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "aviation_submissions_status_idx" ON "aviation_submissions"("status");
CREATE INDEX IF NOT EXISTS "aviation_submissions_requestType_idx" ON "aviation_submissions"("requestType");
CREATE INDEX IF NOT EXISTS "aviation_submissions_createdAt_idx" ON "aviation_submissions"("createdAt");
CREATE INDEX IF NOT EXISTS "aviation_submissions_listingId_idx" ON "aviation_submissions"("listingId");
CREATE UNIQUE INDEX IF NOT EXISTS "aviation_listings_sourceSubmissionId_key" ON "aviation_listings"("sourceSubmissionId");
CREATE INDEX IF NOT EXISTS "aviation_listings_status_category_idx" ON "aviation_listings"("status", "category");
CREATE INDEX IF NOT EXISTS "aviation_listings_status_country_idx" ON "aviation_listings"("status", "country");
CREATE INDEX IF NOT EXISTS "aviation_listings_createdAt_idx" ON "aviation_listings"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'aviation_submissions_listingId_fkey') THEN
    ALTER TABLE "aviation_submissions"
      ADD CONSTRAINT "aviation_submissions_listingId_fkey"
      FOREIGN KEY ("listingId") REFERENCES "aviation_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'aviation_listings_sourceSubmissionId_fkey') THEN
    ALTER TABLE "aviation_listings"
      ADD CONSTRAINT "aviation_listings_sourceSubmissionId_fkey"
      FOREIGN KEY ("sourceSubmissionId") REFERENCES "aviation_submissions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END
$$;
