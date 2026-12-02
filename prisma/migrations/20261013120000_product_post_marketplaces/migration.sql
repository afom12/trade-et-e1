-- Restored 2026-10-14. This migration was applied to the shared database on
-- 2026-10-13, but its file was never committed (the folder was left empty,
-- which makes `prisma migrate status/deploy` fail with P3015). The statements
-- below reproduce the applied result exactly and are idempotent, so they are
-- a no-op where the columns already exist. Additive only: no data is changed.
--
-- Data impact: none on existing rows. Both columns default to an empty array;
-- an empty array on a seller post means "legacy post, attributed to the
-- marketplace of its track" (see lib/marketplace-posting-access.ts).

-- AlterTable
ALTER TABLE "b2b_products" ADD COLUMN IF NOT EXISTS "marketplaces" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "local_products" ADD COLUMN IF NOT EXISTS "marketplaces" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
