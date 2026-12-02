-- CreateTable
CREATE TABLE "new_pkg_plans" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "marketplaces" TEXT[],
    "price" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "termMonths" INTEGER NOT NULL,
    "maxListings" INTEGER NOT NULL,
    "services" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "new_pkg_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "new_pkg_subscriptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "requestKey" TEXT NOT NULL,
    "selectedMarketplaces" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "planName" TEXT NOT NULL,
    "marketplaces" TEXT[],
    "price" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "termMonths" INTEGER NOT NULL,
    "maxListings" INTEGER NOT NULL,
    "services" TEXT[],
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "reviewNote" TEXT,
    "paymentReference" TEXT,
    "paidAmount" DECIMAL(12,2),
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "new_pkg_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "new_pkg_events" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "new_pkg_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "new_pkg_plans_slug_key" ON "new_pkg_plans"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "new_pkg_subscriptions_paymentReference_key" ON "new_pkg_subscriptions"("paymentReference");

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_companyId_status_idx" ON "new_pkg_subscriptions"("companyId", "status");

-- CreateIndex
CREATE INDEX "new_pkg_subscriptions_paidAt_currency_idx" ON "new_pkg_subscriptions"("paidAt", "currency");

-- CreateIndex
CREATE UNIQUE INDEX "new_pkg_subscriptions_companyId_requestKey_planId_key" ON "new_pkg_subscriptions"("companyId", "requestKey", "planId");

-- CreateIndex
CREATE INDEX "new_pkg_events_subscriptionId_createdAt_idx" ON "new_pkg_events"("subscriptionId", "createdAt");

-- AddForeignKey
ALTER TABLE "new_pkg_subscriptions" ADD CONSTRAINT "new_pkg_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "new_pkg_subscriptions" ADD CONSTRAINT "new_pkg_subscriptions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "new_pkg_subscriptions" ADD CONSTRAINT "new_pkg_subscriptions_planId_fkey" FOREIGN KEY ("planId") REFERENCES "new_pkg_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "new_pkg_events" ADD CONSTRAINT "new_pkg_events_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "new_pkg_subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
