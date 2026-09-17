-- Additive global commercial-policy switch. Existing subscription, package,
-- payment, and entitlement records are preserved unchanged.
-- IF NOT EXISTS because the admin route provisions this same table at runtime
-- (ensureCommercialPolicyTableExists in app/api/admin/commercial-policy), so on
-- any environment that already hit that fallback the plain CREATE would fail
-- and wedge the migration history.
CREATE TABLE IF NOT EXISTS "platform_commercial_policy" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "buyerMonetizationEnabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_commercial_policy_pkey" PRIMARY KEY ("id")
);

INSERT INTO "platform_commercial_policy" ("id", "buyerMonetizationEnabled")
VALUES ('global', false)
ON CONFLICT ("id") DO NOTHING;
