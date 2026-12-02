-- Additive only: creates the confidential Tower investor enquiry workflow.
-- Expected data impact: no existing rows or structures are modified.
CREATE TYPE "TowerEnquiryStatus" AS ENUM ('NEW', 'REVIEWING', 'CONTACTED', 'QUALIFIED', 'CLOSED', 'DECLINED');

CREATE TABLE "tower_investor_enquiries" (
  "id" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "country" TEXT NOT NULL,
  "organization" TEXT NOT NULL,
  "jobTitle" TEXT,
  "investmentCategory" TEXT NOT NULL,
  "partnershipPreference" TEXT NOT NULL,
  "investmentCapacity" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "consentAccepted" BOOLEAN NOT NULL DEFAULT false,
  "status" "TowerEnquiryStatus" NOT NULL DEFAULT 'NEW',
  "assignedTo" TEXT,
  "nextFollowUpAt" TIMESTAMP(3),
  "adminNotes" TEXT,
  "adminEmailSentAt" TIMESTAMP(3),
  "confirmationEmailSentAt" TIMESTAMP(3),
  "emailDeliveryError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "tower_investor_enquiries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "tower_investor_enquiries_status_createdAt_idx" ON "tower_investor_enquiries"("status", "createdAt");
CREATE INDEX "tower_investor_enquiries_investmentCategory_idx" ON "tower_investor_enquiries"("investmentCategory");
CREATE INDEX "tower_investor_enquiries_country_idx" ON "tower_investor_enquiries"("country");
CREATE INDEX "tower_investor_enquiries_nextFollowUpAt_idx" ON "tower_investor_enquiries"("nextFollowUpAt");
