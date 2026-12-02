-- Additive only: creates the admin-managed free trial settings table.
-- Expected data impact: none. No existing table, column or row is changed.
-- Until an admin saves settings, the table is empty and the app uses the
-- built-in defaults (lib/seller-trial.ts DEFAULT_TRIAL_SETTINGS), so behaviour
-- is unchanged by applying this migration.
CREATE TABLE "seller_trial_settings" (
    "marketplace" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "days" INTEGER NOT NULL,
    "posts" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "seller_trial_settings_pkey" PRIMARY KEY ("marketplace")
);
