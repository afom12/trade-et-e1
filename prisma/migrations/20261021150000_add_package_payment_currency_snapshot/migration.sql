-- Additive payment-currency snapshot fields. Existing subscriptions remain
-- unchanged; null means the historical price/currency fields are authoritative.
ALTER TABLE "new_pkg_subscriptions"
  ADD COLUMN "catalogPrice" DECIMAL(12,2),
  ADD COLUMN "catalogCurrency" TEXT,
  ADD COLUMN "exchangeRate" DECIMAL(12,6);
