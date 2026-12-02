# ArifPay Payment Ledger

ArifPay hosted checkout is an additive ETB payment option for Ethiopian seller package purchases. Existing Chapa and Stripe behavior is unchanged.

`ArifpayPaymentIntent` stores the server-owned customer, company, package, amount, currency, nonce, provider session, return path, and fulfillment state. `ArifpayPaymentEvent` is an append-only, idempotent webhook audit keyed by the SHA-256 hash of the raw callback body. No existing records are backfilled.

The state flow is `CREATED -> PENDING -> SUCCEEDED`. Provider failures may move an intent to `FAILED` or `CANCELLED`; old unpaid checkouts become `EXPIRED` but remain eligible for reconciliation so a late settlement is not lost. Money received without successful package activation becomes `NEEDS_REVIEW`.

Webhook bodies do not authorize fulfillment. A callback records an event and causes server-to-server verification by session UUID. Fulfillment validates the stored nonce, exact ETB amount, currency, and environment, then activates the package and marks the intent paid in one Prisma transaction.

## Migration data impact

Migration `20261102120000_add_arifpay_payment_ledger` only creates one enum, two tables, indexes, and restrictive foreign keys. It contains no `DROP`, `TRUNCATE`, `DELETE`, column removal, or data backfill. Expected impact was new, empty tables and short catalog locks while the DDL was applied through `DIRECT_URL`. The migration is applied on the configured development database.
