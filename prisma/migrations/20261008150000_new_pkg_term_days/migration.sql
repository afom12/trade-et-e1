-- Additive only: day-based package terms (weekly, daily, custom days).
-- Existing plans and subscriptions get 0 days, so their month-based terms
-- and expiry dates are unchanged. No rows are removed or rewritten.
ALTER TABLE "new_pkg_plans" ADD COLUMN "termDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "new_pkg_subscriptions" ADD COLUMN "termDays" INTEGER NOT NULL DEFAULT 0;
