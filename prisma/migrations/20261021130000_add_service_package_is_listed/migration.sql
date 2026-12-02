-- `isListed` separates "shown on the public /packages pricing page" from
-- `isActive`, which entitlement checks require. Admins hide or show a package
-- from /dashboard/service-packages without affecting its subscribers.
--
-- Data impact: adds one column. Every existing package defaults to listed, so
-- the pricing page keeps showing the admin package list exactly as before.
-- No rows are updated or deleted.
ALTER TABLE "service_packages" ADD COLUMN IF NOT EXISTS "isListed" BOOLEAN NOT NULL DEFAULT true;
