-- Additive only: soft-delete markers for admin "Delete payment".
-- No rows are removed; all existing payments keep NULL (not deleted).
ALTER TABLE "new_pkg_subscriptions" ADD COLUMN "paymentVoidedAt" TIMESTAMP(3);
ALTER TABLE "new_pkg_subscriptions" ADD COLUMN "paymentVoidedBy" TEXT;
ALTER TABLE "new_pkg_subscriptions" ADD COLUMN "paymentVoidReason" TEXT;
