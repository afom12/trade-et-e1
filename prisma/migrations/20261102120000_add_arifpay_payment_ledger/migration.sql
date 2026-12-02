-- Additive ArifPay payment ledger. Existing subscriptions, payments, and orders
-- are not modified or backfilled; the new tables start empty.
-- Non-destructive migration: no DROP, TRUNCATE, or DELETE operations.
CREATE TYPE "ArifpayPaymentStatus" AS ENUM ('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'NEEDS_REVIEW', 'EXPIRED', 'REFUNDED');

CREATE TABLE "arifpay_payment_intents" (
    "id" TEXT NOT NULL,
    "nonce" VARCHAR(100) NOT NULL,
    "sessionId" VARCHAR(128),
    "status" "ArifpayPaymentStatus" NOT NULL DEFAULT 'CREATED',
    "purpose" VARCHAR(64) NOT NULL DEFAULT 'PACKAGE_PURCHASE',
    "userId" TEXT NOT NULL,
    "companyId" TEXT,
    "packageId" TEXT,
    "newPkgPlanIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "onboardingDestination" VARCHAR(512),
    "onboardingPlanSnapshot" JSONB,
    "claimedAt" TIMESTAMP(3),
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'ETB',
    "returnPath" VARCHAR(512) NOT NULL,
    "checkoutUrl" TEXT,
    "paymentMethods" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "beneficiaries" JSONB,
    "providerReference" VARCHAR(256),
    "verifiedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "failureReason" VARCHAR(500),
    "providerMode" VARCHAR(10),
    "providerFee" DECIMAL(12,2),
    "providerCancelledAt" TIMESTAMP(3),
    "refundedAt" TIMESTAMP(3),
    "refundReference" VARCHAR(100),
    "refundAmount" DECIMAL(12,2),
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "resolutionNote" VARCHAR(500),
    "claimReminderSentAt" TIMESTAMP(3),
    "purchaseQuote" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "arifpay_payment_intents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "arifpay_payment_events" (
    "id" TEXT NOT NULL,
    "paymentIntentId" TEXT NOT NULL,
    "eventKey" VARCHAR(64) NOT NULL,
    "eventType" VARCHAR(100) NOT NULL,
    "outcome" VARCHAR(50) NOT NULL,
    "payload" JSONB NOT NULL,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "arifpay_payment_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "arifpay_payment_intents_nonce_key" ON "arifpay_payment_intents"("nonce");
CREATE UNIQUE INDEX "arifpay_payment_intents_sessionId_key" ON "arifpay_payment_intents"("sessionId");
CREATE UNIQUE INDEX "arifpay_payment_intents_providerReference_key" ON "arifpay_payment_intents"("providerReference");
CREATE INDEX "arifpay_payment_intents_userId_createdAt_idx" ON "arifpay_payment_intents"("userId", "createdAt");
CREATE INDEX "arifpay_payment_intents_companyId_status_idx" ON "arifpay_payment_intents"("companyId", "status");
CREATE INDEX "arifpay_payment_intents_status_createdAt_idx" ON "arifpay_payment_intents"("status", "createdAt");
CREATE INDEX "arifpay_payment_intents_purpose_status_claimedAt_idx" ON "arifpay_payment_intents"("purpose", "status", "claimedAt");

CREATE UNIQUE INDEX "arifpay_payment_events_eventKey_key" ON "arifpay_payment_events"("eventKey");
CREATE INDEX "arifpay_payment_events_paymentIntentId_createdAt_idx" ON "arifpay_payment_events"("paymentIntentId", "createdAt");

ALTER TABLE "arifpay_payment_intents" ADD CONSTRAINT "arifpay_payment_intents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "arifpay_payment_intents" ADD CONSTRAINT "arifpay_payment_intents_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "arifpay_payment_intents" ADD CONSTRAINT "arifpay_payment_intents_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "service_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "arifpay_payment_events" ADD CONSTRAINT "arifpay_payment_events_paymentIntentId_fkey" FOREIGN KEY ("paymentIntentId") REFERENCES "arifpay_payment_intents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
