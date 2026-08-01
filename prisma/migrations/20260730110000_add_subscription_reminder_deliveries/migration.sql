CREATE TABLE "subscription_reminder_deliveries" (
  "id" TEXT NOT NULL,
  "subscriptionId" TEXT NOT NULL,
  "milestoneDays" INTEGER NOT NULL,
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "subscription_reminder_deliveries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "subscription_reminder_deliveries_subscriptionId_milestoneDays_key"
ON "subscription_reminder_deliveries"("subscriptionId", "milestoneDays");

CREATE INDEX "subscription_reminder_deliveries_sentAt_idx"
ON "subscription_reminder_deliveries"("sentAt");

ALTER TABLE "subscription_reminder_deliveries"
ADD CONSTRAINT "subscription_reminder_deliveries_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId") REFERENCES "user_subscriptions"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
