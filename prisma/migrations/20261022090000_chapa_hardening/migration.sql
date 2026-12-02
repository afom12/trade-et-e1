-- Chapa hardening. Additive only: new enum values, nullable columns and one
-- index. No rows are modified, backfilled or removed.
--
-- Data impact: none. Existing payment intents keep their status; new columns
-- stay NULL until the application writes them. platform_commercial_policy keeps
-- buyerMonetizationEnabled; a NULL rate means the ETB_TO_USD_RATE env fallback
-- continues to apply.

ALTER TYPE "ChapaPaymentStatus" ADD VALUE IF NOT EXISTS 'REFUNDED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'PAYMENT_ALERT';

ALTER TABLE "chapa_payment_intents"
  ADD COLUMN IF NOT EXISTS "providerMode" VARCHAR(10),
  ADD COLUMN IF NOT EXISTS "providerFee" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "providerCancelledAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "refundedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "refundReference" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "refundAmount" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "resolvedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "resolvedBy" TEXT,
  ADD COLUMN IF NOT EXISTS "resolutionNote" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "claimReminderSentAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "chapa_payment_intents_purpose_status_claimedAt_idx"
  ON "chapa_payment_intents" ("purpose", "status", "claimedAt");

ALTER TABLE "platform_commercial_policy"
  ADD COLUMN IF NOT EXISTS "etbPerUsdRate" DECIMAL(12,6),
  ADD COLUMN IF NOT EXISTS "etbPerUsdRateUpdatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "etbPerUsdRateUpdatedBy" TEXT;
