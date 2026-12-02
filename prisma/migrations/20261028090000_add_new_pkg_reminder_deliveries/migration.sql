-- Expiry reminders for Package Manager (new_pkg_subscriptions) packages.
-- Additive only: one new table, its indexes and a foreign key.
-- No existing table, column or row is modified or removed.
--
-- Data impact: none. The table starts empty; the reminder cron writes one row
-- per subscription and milestone (30/7/1/0 days) as it sends each email.
-- ON DELETE RESTRICT matches the other new_pkg_subscriptions relations, so a
-- delivery record is never removed by deleting its subscription.

CREATE TABLE IF NOT EXISTS "new_pkg_reminder_deliveries" (
  "id" TEXT NOT NULL,
  "subscriptionId" TEXT NOT NULL,
  "milestoneDays" INTEGER NOT NULL,
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "new_pkg_reminder_deliveries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "new_pkg_reminder_deliveries_subscriptionId_milestoneDays_key"
ON "new_pkg_reminder_deliveries"("subscriptionId", "milestoneDays");

CREATE INDEX IF NOT EXISTS "new_pkg_reminder_deliveries_sentAt_idx"
ON "new_pkg_reminder_deliveries"("sentAt");

ALTER TABLE "new_pkg_reminder_deliveries"
ADD CONSTRAINT "new_pkg_reminder_deliveries_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId") REFERENCES "new_pkg_subscriptions"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
