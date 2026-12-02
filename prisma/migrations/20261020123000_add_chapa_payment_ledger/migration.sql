-- Additive Chapa payment ledger. Existing subscriptions, payments, and orders
-- are not modified or backfilled; the new tables start empty.
CREATE TYPE "ChapaPaymentStatus" AS ENUM ('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

CREATE TABLE "chapa_payment_intents" (
    "id" TEXT NOT NULL,
    "transactionReference" VARCHAR(100) NOT NULL,
    "status" "ChapaPaymentStatus" NOT NULL DEFAULT 'CREATED',
    "purpose" VARCHAR(64) NOT NULL DEFAULT 'PACKAGE_PURCHASE',
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "returnPath" VARCHAR(512) NOT NULL,
    "checkoutUrl" TEXT,
    "providerReference" VARCHAR(256),
    "verifiedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "failureReason" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "chapa_payment_intents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "chapa_payment_events" (
    "id" TEXT NOT NULL,
    "paymentIntentId" TEXT NOT NULL,
    "eventKey" VARCHAR(64) NOT NULL,
    "eventType" VARCHAR(100) NOT NULL,
    "outcome" VARCHAR(50) NOT NULL,
    "payload" JSONB NOT NULL,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "chapa_payment_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "chapa_payment_intents_transactionReference_key" ON "chapa_payment_intents"("transactionReference");
CREATE UNIQUE INDEX "chapa_payment_intents_providerReference_key" ON "chapa_payment_intents"("providerReference");
CREATE INDEX "chapa_payment_intents_userId_createdAt_idx" ON "chapa_payment_intents"("userId", "createdAt");
CREATE INDEX "chapa_payment_intents_companyId_status_idx" ON "chapa_payment_intents"("companyId", "status");
CREATE INDEX "chapa_payment_intents_status_createdAt_idx" ON "chapa_payment_intents"("status", "createdAt");
CREATE UNIQUE INDEX "chapa_payment_events_eventKey_key" ON "chapa_payment_events"("eventKey");
CREATE INDEX "chapa_payment_events_paymentIntentId_createdAt_idx" ON "chapa_payment_events"("paymentIntentId", "createdAt");

ALTER TABLE "chapa_payment_intents" ADD CONSTRAINT "chapa_payment_intents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "chapa_payment_intents" ADD CONSTRAINT "chapa_payment_intents_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "chapa_payment_intents" ADD CONSTRAINT "chapa_payment_intents_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "service_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "chapa_payment_events" ADD CONSTRAINT "chapa_payment_events_paymentIntentId_fkey" FOREIGN KEY ("paymentIntentId") REFERENCES "chapa_payment_intents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
