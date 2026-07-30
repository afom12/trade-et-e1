-- Buyer demand board.
--
-- Kept separate from "leads" on purpose: a lead is a private inbound inquiry
-- aimed at one seller, while a demand is public, moderated, time-boxed and
-- fans out to many suppliers. Bolting visibility/moderation/expiry onto every
-- lead row would have changed the semantics of the existing inquiry flow.

DO $$ BEGIN
  CREATE TYPE "DemandStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'CLOSED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "DemandContactRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS "buyer_demands" (
  "id"             TEXT NOT NULL,
  "userId"         TEXT NOT NULL,
  "companyId"      TEXT,
  "title"          TEXT NOT NULL,
  "description"    TEXT NOT NULL,
  "category"       TEXT,
  "quantity"       TEXT NOT NULL,
  "budget"         TEXT,
  "destination"    TEXT,
  "track"          "BusinessTrack" NOT NULL DEFAULT 'international_b2b',
  "contactName"    TEXT NOT NULL,
  "contactPhone"   TEXT NOT NULL,
  "contactEmail"   TEXT,
  "status"         "DemandStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "moderationNote" TEXT,
  "reviewedById"   TEXT,
  "reviewedAt"     TIMESTAMP(3),
  "expiresAt"      TIMESTAMP(3) NOT NULL,
  "maxResponders"  INTEGER NOT NULL DEFAULT 10,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "buyer_demands_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "demand_contact_requests" (
  "id"          TEXT NOT NULL,
  "demandId"    TEXT NOT NULL,
  "companyId"   TEXT NOT NULL,
  "userId"      TEXT NOT NULL,
  "message"     TEXT,
  "status"      "DemandContactRequestStatus" NOT NULL DEFAULT 'PENDING',
  "respondedAt" TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "demand_contact_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "buyer_demands_status_expiresAt_idx" ON "buyer_demands" ("status", "expiresAt");
CREATE INDEX IF NOT EXISTS "buyer_demands_track_status_idx" ON "buyer_demands" ("track", "status");
CREATE INDEX IF NOT EXISTS "buyer_demands_userId_idx" ON "buyer_demands" ("userId");

-- One request per supplier company per demand: re-asking must not burn a
-- second lead credit or spam the buyer.
CREATE UNIQUE INDEX IF NOT EXISTS "demand_contact_requests_demandId_companyId_key"
  ON "demand_contact_requests" ("demandId", "companyId");
CREATE INDEX IF NOT EXISTS "demand_contact_requests_companyId_status_idx"
  ON "demand_contact_requests" ("companyId", "status");
CREATE INDEX IF NOT EXISTS "demand_contact_requests_demandId_status_idx"
  ON "demand_contact_requests" ("demandId", "status");

DO $$ BEGIN
  ALTER TABLE "buyer_demands" ADD CONSTRAINT "buyer_demands_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "buyer_demands" ADD CONSTRAINT "buyer_demands_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "buyer_demands" ADD CONSTRAINT "buyer_demands_reviewedById_fkey"
    FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "demand_contact_requests" ADD CONSTRAINT "demand_contact_requests_demandId_fkey"
    FOREIGN KEY ("demandId") REFERENCES "buyer_demands"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "demand_contact_requests" ADD CONSTRAINT "demand_contact_requests_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "demand_contact_requests" ADD CONSTRAINT "demand_contact_requests_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;
