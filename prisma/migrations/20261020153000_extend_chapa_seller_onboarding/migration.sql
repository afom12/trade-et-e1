-- Additive support for Chapa payments made before a seller company exists.
-- Existing Chapa intents and subscription records are preserved unchanged.
ALTER TABLE "chapa_payment_intents"
  ALTER COLUMN "companyId" DROP NOT NULL,
  ALTER COLUMN "packageId" DROP NOT NULL,
  ADD COLUMN "newPkgPlanIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "onboardingDestination" VARCHAR(512),
  ADD COLUMN "onboardingPlanSnapshot" JSONB,
  ADD COLUMN "claimedAt" TIMESTAMP(3);
