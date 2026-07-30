-- Safety net: guarantee self-serve supplier unlocks are on for buyer packages
-- that were already sold.
--
-- Why this matters: a buyer package promises "unlock N suppliers of your
-- choice" (see the buyer catalog in app/api/packages/route.ts), but for a long
-- time the only code path that could create a SupplierAccessGrant was
-- admin-only — so the quota a buyer had paid for was effectively unspendable
-- without an operator doing it by hand.
--
-- 20260729140000_add_buyer_package_entitlements already defaults the column to
-- true and backfills existing BUYER rows, so on a clean history this statement
-- changes nothing. It is kept as an explicit, idempotent guard for databases
-- that picked the column up through `prisma db push`, where column defaults
-- land but that migration's backfill never runs.
--
-- The column remains the per-package switch: an admin can turn it back off for
-- any package that should stay sourcing-desk curated, and
-- lib/supplier-access.ts refuses the self-serve spend path whenever it is false.
UPDATE "service_packages"
SET "buyerSelfServeUnlock" = true
WHERE "audience" = 'BUYER';
