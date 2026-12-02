-- Additive only: existing subscriptions default to MANUAL (admin-confirmed
-- local payment), which is how every pre-existing row was activated.
-- One Stripe Checkout session can pay several packages, so the session id is
-- indexed but not unique.
ALTER TABLE "new_pkg_subscriptions" ADD COLUMN "paymentMethod" TEXT NOT NULL DEFAULT 'MANUAL';
ALTER TABLE "new_pkg_subscriptions" ADD COLUMN "checkoutSessionId" TEXT;
CREATE INDEX "new_pkg_subscriptions_checkoutSessionId_idx" ON "new_pkg_subscriptions"("checkoutSessionId");
