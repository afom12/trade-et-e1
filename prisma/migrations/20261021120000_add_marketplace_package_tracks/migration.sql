-- Packages were sold for two marketplaces only (Local B2B, International B2B).
-- The pricing catalog now also covers the Local Shop (B2C) and Africa B2B
-- marketplaces plus a cross-marketplace All Access plan.
--
-- Additive only: existing packages and subscriptions keep their current track.
-- ALTER TYPE ... ADD VALUE is not transactional on older PostgreSQL, so each
-- value is added separately and guarded with IF NOT EXISTS to stay re-runnable.
ALTER TYPE "PackageTrack" ADD VALUE IF NOT EXISTS 'LOCAL_SHOP';
ALTER TYPE "PackageTrack" ADD VALUE IF NOT EXISTS 'AFRICA_B2B';
ALTER TYPE "PackageTrack" ADD VALUE IF NOT EXISTS 'ALL_ACCESS';
