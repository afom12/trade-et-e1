# Chapa Payment Ledger

Chapa package payments are persisted before redirecting to the hosted checkout.
`ChapaPaymentIntent` owns the server-authoritative user, company, package, ETB
amount, return path, transaction reference, and state. `ChapaPaymentEvent` is an
append-only audit record for signed webhook deliveries.

Successful fulfillment requires a signed webhook, the Chapa callback, or an
authenticated return-status check, followed by a server-to-server Chapa
verification. The verified reference, amount, currency, and status must match
the stored intent. Payment success and subscription activation occur in one
database transaction and are idempotent.

## Code layout

| File | Responsibility |
|---|---|
| `lib/payments/chapa/client.ts` | HTTP calls to Chapa (15 s timeout), webhook signatures |
| `lib/payments/chapa/schemas.ts` | zod schemas for inputs and Chapa responses |
| `lib/payments/chapa/sanitize.ts` | Makes customization text acceptable to Chapa |
| `lib/payments/chapa/matching.ts` | Reference, currency, and amount comparison |
| `lib/payments/chapa/interpret.ts` | Pure mapping of a verify response to `paid`, `pending`, `failed`, or `cancelled` |
| `lib/payments/chapa/package-checkout.ts` | Dashboard package checkout: eligibility, ETB pricing, locked reserve-or-reuse |
| `lib/payments/chapa/package-payments.ts` | `reconcileChapaPackagePayment`, the single settlement entry point |
| `lib/payments/chapa/sweep.ts` | Scheduled re-verification and 24-hour expiry |
| `lib/payments/chapa/seller-onboarding.ts` | Pre-company checkout and one-time claim |
| `lib/payments/chapa/mode.ts` | Test/live key detection and the live-only production guard |
| `lib/payments/chapa/webhook.ts` | Webhook signature trust, routing, refund handling |
| `lib/payments/chapa/admin.ts` | Admin ledger queries and actions (re-verify, resolve, refund) |
| `lib/exchange-rate.ts` | Database-backed ETB-per-USD rate shared by all instances |

## Status transitions

`CREATED → PENDING → SUCCEEDED | FAILED | CANCELLED | EXPIRED | NEEDS_REVIEW`,
and `SUCCEEDED | NEEDS_REVIEW → REFUNDED`.

- `SUCCEEDED`, `NEEDS_REVIEW` and `REFUNDED` are final for automation. Refunds
  move a payment to `REFUNDED` only through `applyChapaRefund`, which also
  cancels the subscriptions the payment activated (matched by
  `checkoutSessionId = tx_ref`, or legacy `paymentReference = chapa:<ref>`).
- An operator can send a `NEEDS_REVIEW` payment back through settlement
  ("retry activation"), or close it with `resolvedAt`/`resolutionNote`.
- A pending re-verification never moves an `EXPIRED` intent back to `PENDING`.
- `FAILED`, `CANCELLED`, and `EXPIRED` are re-verified if Chapa is asked again, so
  a late success still settles. Intents without a `checkoutUrl` are never sent to
  Chapa.
- Unsettled outcomes are written with a guard (`status NOT IN final`) so a
  concurrent settlement is never downgraded; settlement runs under a
  `SELECT ... FOR UPDATE` row lock.
- A paid intent whose fulfillment throws a non-transient error is rolled back and
  flagged `NEEDS_REVIEW` with its `providerReference` and `paidAt` kept. Transient
  Prisma errors (connectivity, pool/transaction timeouts, conflicts) are rethrown
  so the caller retries.
- Checkout creation holds the company advisory lock while it reuses an open
  intent or reserves a new one; the Chapa HTTP call happens after the lock is
  released.

Subscription rows record `paidAmount` in the plan's currency; the intent keeps
the charged ETB `amount`. No schema change was needed for these rules.

## Data impact

Migration `20261020123000_add_chapa_payment_ledger` is additive. It creates one
enum, two empty tables, indexes, and restrictive foreign keys. It does not alter,
delete, or backfill existing Stripe, subscription, order, or customer records.

Migration `20261020153000_extend_chapa_seller_onboarding` adds plan IDs,
onboarding destination, and claim time to the ledger, and permits the company
and legacy package references to remain null until a new seller creates their
company. Existing rows and foreign keys are preserved.

Migration `20261021120000_add_chapa_review_and_expiry_statuses` adds the
`NEEDS_REVIEW` and `EXPIRED` values to `ChapaPaymentStatus` with
`ALTER TYPE ... ADD VALUE IF NOT EXISTS`. It modifies no rows; existing intents
keep their status. Expected data impact: none until the application writes the
new values.

Migration `20261022090000_chapa_hardening` adds the `REFUNDED` payment status
and the `PAYMENT_ALERT` notification type (`ADD VALUE IF NOT EXISTS`). It adds
nullable intent columns (`providerMode`, `providerFee`, `providerCancelledAt`,
refund fields, resolution fields, `claimReminderSentAt`) and an index on
`(purpose, status, claimedAt)`. It also adds nullable `etbPerUsdRate` columns to
`platform_commercial_policy`. Expected data impact: none. No rows are modified,
existing statuses are kept, and a NULL rate keeps the `ETB_TO_USD_RATE`
fallback.

Migration `20261022120000_package_purchase_policy` adds to `new_pkg_subscriptions`
the nullable `purchaseKind`, `upgradeCredit`, `scheduledStartAt` and
`replacesSubscriptionIds TEXT[] NOT NULL DEFAULT '{}'`, and to
`chapa_payment_intents` the nullable `purchaseQuote JSONB`. Expected data
impact: none. Existing rows get NULL or an empty array; NULL `purchaseKind`
means the policy is decided at activation.
