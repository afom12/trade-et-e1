-- IF NOT EXISTS guards let this apply to databases where these columns were
-- already introduced via `prisma db push` before the migration was written.
ALTER TABLE "service_packages"
ADD COLUMN IF NOT EXISTS "maxListings" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN IF NOT EXISTS "featuredListings" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "verifiedBadgeEligible" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "leadAccess" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "analyticsAccess" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "prioritySupport" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "marketplaceVisibility" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS "maxTeamMembers" INTEGER NOT NULL DEFAULT 1;

-- Existing paid seller packages previously granted unlimited listings and
-- featured eligibility. Preserve those purchased expectations until an admin
-- intentionally configures more specific limits.
UPDATE "service_packages"
SET
  "maxListings" = 9999,
  "featuredListings" = true,
  "leadAccess" = true,
  "analyticsAccess" = true,
  "prioritySupport" = true,
  "maxTeamMembers" = 9999
WHERE "audience" = 'SELLER';
