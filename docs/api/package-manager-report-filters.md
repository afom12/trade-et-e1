# Package Manager report filters

`GET /api/admin/new-pkgcontroller/analytics` continues to provide both report aggregates and payment rows for the separate UI tabs. Optional `currency` accepts ETB or USD; optional `marketplace` accepts LOCAL_SHOP, LOCAL_B2B, AFRICA_B2B, GLOBAL_MARKET or INTERNATIONAL_B2B and matches subscriptions whose `marketplaces` include it. Invalid values return 400.

Optional `view` limits the work done per request: `summary` (Sales & revenue) skips payment rows, returning `sales: []`; `payments` (Payment history) skips aggregates, returning empty `byCurrency`, `byPackage`, `byMarketplaceCoverage`, `daily`, `requestStatuses` and `activeSubscriptions: 0`. `totalSales` is always returned. Omitting `view` returns everything (backward compatible); other values return 400.

`GET /subscriptions` returns only the event fields the history panel renders (`id`, `action`, `note`, `createdAt`, `eventType`, `previousStatus`, `newStatus`, `replacementSubscriptionId`); event `metadata` and actor fields are no longer included. Use `GET /events` for full audit data. Date ranges are UTC, from inclusive and to exclusive, up to 366 days. Package, marketplace, currency and date filters apply to revenue aggregates, daily values and payment rows. Currency, marketplace and package also restrict request status counts and current active subscriptions; those use request creation dates and current active state respectively.

`GET /api/admin/new-pkgcontroller/subscriptions` combines status with search using AND so search cannot overwrite effective active/expired checks. Search, companyId and planId are validated as optional strings up to 200 characters. No schema changes.
