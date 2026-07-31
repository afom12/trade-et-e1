ALTER TABLE "service_packages"
ADD COLUMN "sellerCanPostProducts" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sellerCanMessage" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sellerCanViewProfiles" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sellerCanReceiveInquiries" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sellerCanRespondDemands" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "companyProfileVisibility" BOOLEAN NOT NULL DEFAULT false;

-- Preserve the capabilities existing paid seller packages delivered before
-- these actions became independently configurable.
UPDATE "service_packages"
SET
  "sellerCanPostProducts" = "marketplaceVisibility",
  "sellerCanMessage" = "leadAccess",
  "sellerCanViewProfiles" = true,
  "sellerCanReceiveInquiries" = "leadAccess",
  "sellerCanRespondDemands" = "leadAccess",
  "companyProfileVisibility" = "marketplaceVisibility"
WHERE "audience" = 'SELLER';
