-- Additive consultancy intake storage and email-delivery audit metadata.
-- Data impact: creates a new table and enum only; no existing rows are changed
-- or removed.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ConsultancyLeadStatus') THEN
    CREATE TYPE "ConsultancyLeadStatus" AS ENUM (
      'NEW',
      'CONTACTED',
      'CONSULTATION_SCHEDULED',
      'PROPOSAL_SENT',
      'WON',
      'LOST'
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "consultancy_leads" (
  "id" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "companyOrg" TEXT,
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "countryCity" TEXT NOT NULL,
  "applicantType" TEXT NOT NULL,
  "sector" TEXT,
  "serviceInterested" TEXT NOT NULL,
  "needDescription" TEXT NOT NULL,
  "businessDetails" TEXT NOT NULL,
  "investmentSize" TEXT,
  "timeline" TEXT,
  "documentUrl" TEXT,
  "preferredMode" TEXT,
  "disclaimerAccepted" BOOLEAN NOT NULL DEFAULT false,
  "status" "ConsultancyLeadStatus" NOT NULL DEFAULT 'NEW',
  "adminNotes" TEXT,
  "adminEmailSentAt" TIMESTAMP(3),
  "confirmationEmailSentAt" TIMESTAMP(3),
  "emailDeliveryError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "consultancy_leads_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "consultancy_leads" ADD COLUMN IF NOT EXISTS "sector" TEXT;
ALTER TABLE "consultancy_leads" ADD COLUMN IF NOT EXISTS "adminEmailSentAt" TIMESTAMP(3);
ALTER TABLE "consultancy_leads" ADD COLUMN IF NOT EXISTS "confirmationEmailSentAt" TIMESTAMP(3);
ALTER TABLE "consultancy_leads" ADD COLUMN IF NOT EXISTS "emailDeliveryError" TEXT;

CREATE INDEX IF NOT EXISTS "consultancy_leads_status_idx" ON "consultancy_leads"("status");
CREATE INDEX IF NOT EXISTS "consultancy_leads_createdAt_idx" ON "consultancy_leads"("createdAt");
CREATE INDEX IF NOT EXISTS "consultancy_leads_serviceInterested_idx" ON "consultancy_leads"("serviceInterested");
