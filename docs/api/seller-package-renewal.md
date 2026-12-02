# Seller renewal access contract

`POST /api/new-pkgcontroller/requests` creates a fresh pending subscription for each repeat purchase with a new request key. Active and expired purchases do not block a new paid request. An overlapping pending request returns 409; replaying the original request key returns its original subscriptions.

`PATCH /api/admin/new-pkgcontroller/subscriptions` confirms a local payment and activates its pending subscription. Terms start at approval; paid subscriptions retain separate expiry dates and stack. Stripe confirmation uses the same activation path for card purchases.

Company posting APIs resolve live Package Manager access before legacy access for the requested track. Expiry is exclusive (`endDate > now`). Pending and expired subscriptions grant no access. Listing limits reflect active allowances; existing approved and pending listings consume that capacity. Insufficient access or exhausted slots return 403.

Company entitlement summaries sum active listing allowances instead of reporting only the largest package. Per-marketplace access still uses only allowances covering that marketplace. No request or response fields were added.
