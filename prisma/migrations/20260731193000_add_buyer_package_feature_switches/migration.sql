ALTER TABLE "service_packages"
ADD COLUMN "buyerCanPostRequests" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "buyerCanSaveProducts" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "buyerCanViewSupplierProfiles" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "buyerCanUnlockSupplierContacts" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "service_packages"
ALTER COLUMN "buyerSelfServeUnlock" SET DEFAULT false,
ALTER COLUMN "buyerCanMessageSuppliers" SET DEFAULT false;

-- Preserve the buyer capabilities sold by existing packages. New packages
-- start with all four switches off and are configured explicitly by admins.
UPDATE "service_packages"
SET
  "buyerCanPostRequests" = true,
  "buyerCanSaveProducts" = true,
  "buyerCanViewSupplierProfiles" = true,
  "buyerCanUnlockSupplierContacts" = true
WHERE "audience" = 'BUYER';
