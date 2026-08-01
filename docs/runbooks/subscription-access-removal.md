# Subscription Access Removal

When an administrator selects **Remove access** on an active subscription:

1. The API changes the record to `CANCELLED` and closes its access window.
2. Entitlement checks stop granting package features immediately.
3. The payment reference and subscription record remain available for audit.
4. A transactional email tells the subscriber that the package is inactive.
5. Buyer subscription history displays `INACTIVE` and explains that access was removed.

Email delivery uses the configured transactional SMTP transport. A delivery
failure is logged as `package-access-removed-notification` but does not roll
back the access change. Support should contact the subscriber manually when
that failure appears in application logs.

If access was removed in error, use **Reactivate** in the admin subscription
table. Reactivation starts a new package period and allowance from that time.
