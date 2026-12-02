# Chapa Payment Gateway Runbook

## Configuration

Configure these server-only environment variables; never expose them with a
`NEXT_PUBLIC_` prefix:

- `CHAPA_SECRET_KEY`: Chapa test or live secret key.
- `CHAPA_WEBHOOK_SECRET`: random webhook secret configured in the Chapa dashboard.
- `CHAPA_API_URL`: optional override; defaults to `https://api.chapa.co/v1`.
- `NEXT_BASE_URL`: public application origin used for callback and return URLs.
- `CRON_SECRET`: shared with the scheduler that calls the reconciliation sweep.
  Vercel Cron sends it automatically as `Authorization: Bearer <CRON_SECRET>`.
- `CHAPA_REQUIRE_LIVE`: optional. Live mode is enforced automatically on Vercel
  production; set `true` to enforce it on any other production host, or `false`
  to opt out on a production-like test deployment.

**Switching keys (test to live).** Checkouts opened with the old key can no
longer be verified or cancelled with the new one. They close themselves as
`FAILED` the next time they are checked (see "Investigating a payment"); no
manual cleanup is needed.

**Live checklist.** Production must use the live secret key (`CHASECK-…`) and
the live webhook secret. With a `CHASECK_TEST` key, production refuses Chapa
checkout (`503`) and logs `Chapa is misconfigured`. A test-mode payment that
reaches a live-only environment is held as `NEEDS_REVIEW` and grants nothing.

Register `/api/payments/chapa/webhook` as the webhook URL in the Chapa
dashboard. Each checkout also sends `/api/payments/chapa/callback` as its
`callback_url`; that route only triggers a verification and needs no
configuration. Test and live keys must not be mixed when verifying transactions.

Chapa dashboard settings (Chapa support, 2026-10-30: the receipt redirects to the
Return URL only when it is configured and reachable, and the redirect time is set):

| Field | Value (testing site; production uses its own domain) |
| --- | --- |
| Callback URL | `https://tradeet-dev.vercel.app/api/payments/chapa/callback` |
| Return URL | `https://tradeet-dev.vercel.app/api/payments/chapa/return` |
| Receipt redirect time (settings / account settings) | a few seconds |

Each checkout also sends its own callback and return URLs. The app opens checkout
in the same tab; after paying, the payer lands on the receipt page
`/payment/success` (see `docs/api/chapa-payments-api.md`).

## Reconciliation sweep

`vercel.json` schedules `GET /api/cron/chapa-reconcile` every 5 minutes. Vercel
runs crons only on production deployments, and **sub-daily schedules need a Vercel
Pro plan**. On Hobby, change the schedule to daily or call the endpoint from an
external scheduler with `Authorization: Bearer <CRON_SECRET>`. Without
`CRON_SECRET` the endpoint returns `401`.

The sweep settles payments whose webhook was missed, cancels and expires
checkouts with no outcome after 24 hours, and reminds unclaimed onboarding
payers. It is safe to run concurrently with webhooks and with itself. Alert when
the response has `needsReview > 0` or `errors > 0`, or the job stops running.

Apply migrations `20261021120000_add_chapa_review_and_expiry_statuses`,
`20261021150000_add_package_payment_currency_snapshot` and
`20261022090000_chapa_hardening` (`npx prisma migrate deploy` with `DIRECT_URL`)
**before** deploying this code. The build does not apply migrations.

## Payments needing review

Use **Admin → Payments** (`/dashboard/payments`). The **Needs review** and
**Unclaimed onboarding** tabs are the work queues, and admins receive a
`PAYMENT_ALERT` notification for each new item.

- **Needs review**: the customer was charged but access was not granted.
  `failureReason` says why (for example an archived package, an amount mismatch,
  or a test-mode payment in production). Fix the cause, then **Retry activation**.
  Otherwise **Refund**, or grant access manually and **Mark resolved** with a note.
- **Unclaimed onboarding**: the seller paid during "become a seller" but never
  created a workspace. They get one reminder email after 24 hours. Contact them,
  refund, or mark resolved.
- **Refund**: sends the refund to Chapa. A full refund always cancels the package;
  for a partial refund you choose. Chapa's processing fee is not returned and the
  refund is deducted from your Chapa balance.

Refunds made directly in the Chapa dashboard reach us via the `charge.refunded`
webhook and cancel the package automatically.

## Investigating a payment

Look up the intent by `transactionReference` in `chapa_payment_intents`:

- `PENDING` with no recent webhook: open `/api/payments/chapa/callback?tx_ref=<ref>`
  to re-verify it against Chapa.
- `FAILED`, `CANCELLED`, or `EXPIRED`: no payment was received; `failureReason`
  says why.
- `NEEDS_REVIEW`: see "Payments needing review" above.
- `CANCELLED` with "Chapa kept the link open; a late payment still settles":
  the buyer cancelled or replaced a checkout Chapa would not cancel (usually
  one already cancelled on Chapa's page). The sweep keeps re-verifying it for
  72 hours; a late payment settles, or goes to **Needs review** if the company
  bought something else meanwhile (refund it).
- `FAILED` with "Chapa cannot take payment for this checkout under the current
  API key": the checkout was opened in the other mode (usually test mode before
  the switch to live keys). Chapa answers verify with `401 Secret key mode
  mismatch with transaction mode` (or `400 Invalid transaction reference`), so
  no money can ever arrive for it. Reconciliation closes it after 10 minutes
  (on the next page load, pay or cancel action, or sweep) so it no longer blocks
  new payments. A `401` with any other message (a bad API key) closes nothing.
- `SUCCEEDED`: the linked subscription has `checkoutSessionId = <ref>` and a
  `paymentReference` beginning with `chapa:`.

## Safety and rollout

Seller package checkout persists an internal payment intent before redirecting.
Webhook and authenticated return reconciliation both re-query Chapa and compare
the stored reference, amount, and currency before atomically activating access.
Stripe routes remain independent and unchanged.

Before enabling live keys, complete a hosted test payment through a publicly
deployed HTTPS origin, confirm the signed webhook event is stored, confirm one
subscription is activated, and replay the webhook to prove idempotency. Keep
test and live API keys and webhook secrets strictly separate.

The new-seller journey supports payment before a company exists. Those intents
use purpose `SELLER_ONBOARDING`, retain the selected plan snapshots, and receive
their company relation only when the authenticated business-details transaction
claims the verified payment. A transaction reference can be claimed once.

Chapa retries unacknowledged webhooks, so repeated events must be safe.

An authenticated return-page poll reconciles a payment if the webhook is
delayed. Never activate access from the browser redirect alone.
