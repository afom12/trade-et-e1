-- Admin lock for seller companies (status SUSPENDED): when, by whom and why.
-- Additive only: three nullable columns, no defaults to backfill, no existing
-- data changed or removed.
ALTER TABLE "Company" ADD COLUMN "suspendedAt" TIMESTAMP(3);
ALTER TABLE "Company" ADD COLUMN "suspendedById" TEXT;
ALTER TABLE "Company" ADD COLUMN "suspensionReason" VARCHAR(500);
