-- Package purchase policy (upgrade-only, renewals, no double payment).
-- Additive only: nullable columns and one array column with an empty default.
-- No rows are modified, backfilled or removed.
--
-- Data impact: none. Existing subscriptions get purchaseKind NULL and an empty
-- replacesSubscriptionIds array; the application treats NULL as "decide at
-- activation". Existing Chapa payment intents get purchaseQuote NULL.

ALTER TABLE "new_pkg_subscriptions"
  ADD COLUMN IF NOT EXISTS "purchaseKind" TEXT,
  ADD COLUMN IF NOT EXISTS "replacesSubscriptionIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "upgradeCredit" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "scheduledStartAt" TIMESTAMP(3);

ALTER TABLE "chapa_payment_intents"
  ADD COLUMN IF NOT EXISTS "purchaseQuote" JSONB;
