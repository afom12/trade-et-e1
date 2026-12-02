# Seller repeat purchases and renewal

1. Open Seller Workspace → Packages. Buy the same paid package again or choose another available package when posting slots are full or a term has ended.
2. Local payment requests remain pending until an admin confirms the exact payment amount, reference and payment time in Package Manager → Requests & subscriptions. Card packages activate after Stripe confirms payment. Pending requests grant no slots and overlapping pending requests prevent duplicate purchases.
3. The term begins at activation, not at request creation. Active paid packages stack their listing limits and retain independent end dates. Package Manager access takes precedence over legacy access for the selected track; a package for another track cannot unlock posting.
4. The Packages page refreshes status every 15 seconds and on window focus. Post Product also refreshes while approval is pending and when an active term ends; server actions enforce expiry immediately. If another request is pending, the posting summary links to payment/approval status.
5. At the exact end date a package stops granting access and slots, even if its stored status still says ACTIVE. Purchase a new package to resume access; expired records are never reactivated by renewal.
6. Existing approved and in-review products remain stored and consume slots in the new allowance. Renewal does not reset product usage. Archive unused listings or buy sufficient capacity to post additional products.

No schema changes or migration are required. Existing payment confirmation, authorization, transaction and audit requirements remain in force.
