-- Data impact: normalize the legacy `global` marketplace identifier on package
-- rows to the canonical `GLOBAL_MARKET` identifier. Package rows, subscriptions,
-- prices, slugs, and historical records are preserved.
UPDATE "new_pkg_plans"
SET "marketplaces" = CASE
  WHEN 'GLOBAL_MARKET' = ANY("marketplaces")
    THEN array_remove("marketplaces", 'global')
  ELSE array_replace("marketplaces", 'global', 'GLOBAL_MARKET')
END
WHERE 'global' = ANY("marketplaces");
