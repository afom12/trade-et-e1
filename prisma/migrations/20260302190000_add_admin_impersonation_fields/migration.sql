-- Add Better Auth admin plugin fields for user/session impersonation.
ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS "role" TEXT;

UPDATE "user"
SET "role" = 'user'
WHERE "role" IS NULL;

ALTER TABLE "user"
ALTER COLUMN "role" SET DEFAULT 'user',
ALTER COLUMN "role" SET NOT NULL;

ALTER TABLE "user"
ADD COLUMN IF NOT EXISTS "banned" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "banReason" TEXT,
ADD COLUMN IF NOT EXISTS "banExpires" TIMESTAMP(3);

ALTER TABLE "session"
ADD COLUMN IF NOT EXISTS "impersonatedBy" TEXT;
