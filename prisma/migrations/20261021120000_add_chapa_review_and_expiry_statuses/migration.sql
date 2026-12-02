-- Additive: two new Chapa payment statuses. Existing intents keep their current
-- status; no rows are modified, backfilled, or removed.
ALTER TYPE "ChapaPaymentStatus" ADD VALUE IF NOT EXISTS 'NEEDS_REVIEW';
ALTER TYPE "ChapaPaymentStatus" ADD VALUE IF NOT EXISTS 'EXPIRED';
