CREATE TABLE "ae_checkout_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "stripe_session_id" VARCHAR(256),
    "stripe_payment_intent_id" VARCHAR(256),
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" VARCHAR(16) NOT NULL DEFAULT 'USD',
    "cart" JSONB NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ae_checkout_sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ae_checkout_sessions_stripe_session_id_key" ON "ae_checkout_sessions"("stripe_session_id");
CREATE UNIQUE INDEX "ae_checkout_sessions_stripe_payment_intent_id_key" ON "ae_checkout_sessions"("stripe_payment_intent_id");
CREATE INDEX "ae_checkout_sessions_user_id_status_idx" ON "ae_checkout_sessions"("user_id", "status");

ALTER TABLE "ae_checkout_sessions"
ADD CONSTRAINT "ae_checkout_sessions_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
