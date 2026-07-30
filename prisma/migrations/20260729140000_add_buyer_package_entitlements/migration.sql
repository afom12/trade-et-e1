-- Buyer-audience entitlements. Until now only "maxRequests" (supplier contact
-- unlocks) meant anything for a BUYER package; every other entitlement column
-- was seller-shaped, so the buyer dashboard's "locked" tiles were hardcoded
-- rather than driven by the package an admin configured.
--
-- IF NOT EXISTS guards keep this replayable on databases already advanced via
-- `prisma db push`, matching 20260729120000_add_service_package_entitlements.
--
-- Defaults intentionally lean permissive: buyer demand (RFQs) is the inventory
-- sold to sellers, so capping it works against the marketplace. These are
-- abuse ceilings, not paywalls.
ALTER TABLE "service_packages"
ADD COLUMN IF NOT EXISTS "buyerMaxRfqs" INTEGER NOT NULL DEFAULT 100,
ADD COLUMN IF NOT EXISTS "buyerMaxSavedProducts" INTEGER NOT NULL DEFAULT 999,
ADD COLUMN IF NOT EXISTS "buyerSelfServeUnlock" BOOLEAN NOT NULL DEFAULT true;

-- Buyers who already paid keep self-serve unlocking of the suppliers their
-- package includes: making a paying buyer wait on an operator to see a
-- supplier they already bought is friction with no upside.
UPDATE "service_packages"
SET
  "buyerMaxRfqs" = GREATEST("maxRequests" * 10, 100),
  "buyerMaxSavedProducts" = 999,
  "buyerSelfServeUnlock" = true
WHERE "audience" = 'BUYER';

-- Seller packages never read these columns (see lib/company-access.ts); pin
-- them to neutral values so an audience switch can't inherit odd limits.
UPDATE "service_packages"
SET "buyerMaxRfqs" = 100, "buyerMaxSavedProducts" = 999, "buyerSelfServeUnlock" = false
WHERE "audience" = 'SELLER';
