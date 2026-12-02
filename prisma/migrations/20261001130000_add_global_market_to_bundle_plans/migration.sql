-- Data impact: add GLOBAL_MARKET coverage to existing Free and All Access
-- package definitions. No rows, columns, or historical records are removed.
UPDATE "new_pkg_plans"
SET "marketplaces" = array_append("marketplaces", 'GLOBAL_MARKET')
WHERE ("slug" = 'free' OR "slug" LIKE 'all-access-%')
  AND NOT ('GLOBAL_MARKET' = ANY("marketplaces"));
