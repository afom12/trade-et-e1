-- Add seller business track to support dashboard routing by company type.
CREATE TYPE "BusinessTrack" AS ENUM ('local_ecommerce', 'international_b2b', 'global');

ALTER TABLE "Company"
ADD COLUMN "businessTrack" "BusinessTrack";

UPDATE "Company"
SET "businessTrack" = 'local_ecommerce'::"BusinessTrack"
WHERE "businessTrack" IS NULL;

ALTER TABLE "Company"
ALTER COLUMN "businessTrack" SET NOT NULL;
