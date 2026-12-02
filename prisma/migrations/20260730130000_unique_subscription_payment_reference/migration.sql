-- Back the idempotency check in lib/package-subscription-activation.ts with a
-- real constraint: without this, two concurrent Stripe webhook deliveries for
-- the same payment can both pass the "already activated?" read and each
-- create/activate a subscription. NULL is excluded so unpaid/PENDING rows
-- (paymentReference is null) never collide.
CREATE UNIQUE INDEX "user_subscriptions_paymentReference_key"
  ON "user_subscriptions" ("paymentReference")
  WHERE "paymentReference" IS NOT NULL;
