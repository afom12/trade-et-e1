-- Moderation decisions previously notified by email only, leaving the in-app
-- notification bell silent for the two flows an admin actually moderates:
-- seller product listings, and buyer-posted buying requests (BuyerDemand).
--
-- ALTER TYPE ... ADD VALUE is not transactional on older PostgreSQL, so each
-- value is added separately and guarded with IF NOT EXISTS to stay re-runnable.
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'LISTING_DECISION';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'DEMAND_DECISION';
