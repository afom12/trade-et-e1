-- Company storefront profile.
--
-- Every column below backs a value rendered on the public company profile at
-- /company/[id] and is edited by the company itself from its dashboard. They
-- are all nullable: a company that has not filled a field simply does not get
-- that section on its public profile, rather than getting invented content.
--
-- IF NOT EXISTS guards let this migration apply cleanly to development
-- databases where the columns were already introduced via `prisma db push`.

ALTER TABLE "Company"
ADD COLUMN IF NOT EXISTS "tagline" TEXT,
ADD COLUMN IF NOT EXISTS "description" TEXT,
ADD COLUMN IF NOT EXISTS "logoUrl" TEXT,
ADD COLUMN IF NOT EXISTS "bannerUrl" TEXT,
ADD COLUMN IF NOT EXISTS "aboutImageUrl" TEXT,
ADD COLUMN IF NOT EXISTS "yearEstablished" INTEGER,
ADD COLUMN IF NOT EXISTS "employeeCount" TEXT,
ADD COLUMN IF NOT EXISTS "facilitiesCount" INTEGER,
ADD COLUMN IF NOT EXISTS "exportMarkets" TEXT,
ADD COLUMN IF NOT EXISTS "exportCapabilities" TEXT,
ADD COLUMN IF NOT EXISTS "companyUpdates" TEXT,
ADD COLUMN IF NOT EXISTS "certifications" TEXT,
ADD COLUMN IF NOT EXISTS "shippingTerms" TEXT,
ADD COLUMN IF NOT EXISTS "packagingDetails" TEXT,
ADD COLUMN IF NOT EXISTS "oemCapability" TEXT,
ADD COLUMN IF NOT EXISTS "paymentTerms" TEXT,
ADD COLUMN IF NOT EXISTS "whyBuyReasons" TEXT,
ADD COLUMN IF NOT EXISTS "operatingHours" TEXT,
ADD COLUMN IF NOT EXISTS "onTimeDeliveryRate" INTEGER;

-- Buyer-submitted reviews shown on the public profile. The rating average and
-- count rendered on the storefront are computed from these rows only.
CREATE TABLE IF NOT EXISTS "company_reviews" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "authorId" TEXT,
    "reviewerName" TEXT NOT NULL,
    "reviewerCountry" TEXT NOT NULL DEFAULT 'ET',
    "rating" INTEGER NOT NULL DEFAULT 5,
    "comment" TEXT NOT NULL,
    "isVerifiedBuyer" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_reviews_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "company_reviews_companyId_createdAt_idx"
ON "company_reviews"("companyId", "createdAt");

DO $$
BEGIN
    ALTER TABLE "company_reviews"
    ADD CONSTRAINT "company_reviews_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "company_reviews"
    ADD CONSTRAINT "company_reviews_authorId_fkey"
    FOREIGN KEY ("authorId") REFERENCES "user"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;
