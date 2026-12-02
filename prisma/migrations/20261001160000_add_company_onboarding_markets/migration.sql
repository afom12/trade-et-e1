-- Data impact: add an empty marketplace-selection array to Company records.
-- Existing companies, memberships, products, subscriptions, and verification data are preserved.
ALTER TABLE "Company" ADD COLUMN "onboardingMarkets" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
