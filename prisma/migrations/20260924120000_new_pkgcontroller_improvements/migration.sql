-- AlterTable
ALTER TABLE "new_pkg_events" ADD COLUMN "eventType" TEXT,
ADD COLUMN "previousStatus" TEXT,
ADD COLUMN "newStatus" TEXT,
ADD COLUMN "previousSubscriptionId" TEXT,
ADD COLUMN "replacementSubscriptionId" TEXT,
ADD COLUMN "metadata" JSONB;

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_companyId_status_endDate_idx" ON "new_pkg_subscriptions"("companyId", "status", "endDate");

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_paidAt_currency_planId_idx" ON "new_pkg_subscriptions"("paidAt", "currency", "planId");

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_planId_idx" ON "new_pkg_subscriptions"("planId");

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_status_idx" ON "new_pkg_subscriptions"("status");

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_createdAt_idx" ON "new_pkg_subscriptions"("createdAt");

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_startDate_endDate_idx" ON "new_pkg_subscriptions"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "new_pkg_events_actorId_createdAt_idx" ON "new_pkg_events"("actorId", "createdAt");
