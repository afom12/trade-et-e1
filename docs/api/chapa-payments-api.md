# Chapa Payments API

The Chapa integration is isolated under `lib/payments/chapa` and
`/api/payments/chapa`. It does not replace or modify Stripe checkout.

## Initialize hosted checkout

`POST /api/payments/chapa/initialize` requires an authenticated company owner or
admin and accepts only `packageId`, `companyId`, and an optional same-origin
`returnTo`. The server loads the package and customer (supporting both `ServicePackage` and `NewPkgPlan`), validates upgrade
eligibility, converts USD catalog prices to ETB using the server exchange rate,
and persists the payment intent before calling Chapa. Browser-supplied prices or
customer identities are not accepted.

Checkout runs under the company lock. An open Chapa checkout is **never reused**
(2026-10-30): a link the payer cancelled stays "pending" at Chapa but shows "This
payment has been cancelled by the user". A new attempt closes the open checkout
first (`closeOpenChapaCheckout` with `payerLeft`) and opens a fresh one. One Chapa
reports as paid is never closed and the new attempt is refused (`409
PAYMENT_IN_PROGRESS`), so nobody pays twice. While another request is still
opening a checkout the API returns `409`. New-package-controller plans
may be priced in ETB or USD; free plans do not enter checkout. An overlapping
request awaiting admin approval returns `409`, matching card checkout.

Chapa is the local (ETB) gateway and always charges ETB; Stripe is the USD gateway (see `new-pkgcontroller.md`, "Gateway and currency rule"). ETB catalog prices are unchanged; USD catalog prices
are converted with the current server exchange rate. Fulfillment stores the
original catalog price/currency, charged ETB amount, and ETB-per-USD rate on the
subscription so webhook verification and revenue reporting use the actual charge.

The server generates `tx_ref`, callback URL, and return URL. Package purchases
and "become a seller" checkouts both return through
`/api/payments/chapa/return/{txRef}`, whose URL intentionally has no query
string. The fixed dashboard Return URL `/api/payments/chapa/return` behaves the
same, reading Chapa's `trx_ref`/`tx_ref` from the address (also when `&` arrives
as `&amp;`), or the signed-in payer's latest checkout when it is missing. Both
use `chapaReturnDestination` (`lib/payments/chapa/return-flow.ts`).

### Opening the hosted checkout (updated 2026-10-30)

Checkout opens **in the same tab** (`useChapaCheckoutTab`,
`components/chapa-checkout-tab.tsx`). Chapa redirects to the Return URL after its
receipt when the Return URL and the receipt redirect time are set in the Chapa
dashboard. The page that started the payment remembers it for that tab
(`lib/payments/chapa/checkout-tab.ts`, 2 hours); a payer who comes back with Back
or Chapa's "Go back" is sent through `/api/payments/chapa/return/{txRef}` too. The
earlier new-tab design with a waiting dialog was removed: on phones (browsers
opened from chat apps) the second tab confused payers.

When the signed-in payer owns the checkout, the return route first verifies it
with Chapa. A paid checkout is settled. One still unpaid is closed
(`closeOpenChapaCheckout` with `payerLeft`, which skips the 10-minute
mid-payment wait because the payer has left Chapa's page), so the next attempt
opens a fresh checkout instead of resuming a link Chapa refuses. A late payment
on a closed checkout is still settled by the sweep. Destinations:

| Purpose | Result | Redirect |
| --- | --- | --- |
| any | paid, under review, or not yet known | `/payment/success?ref={txRef}` (receipt; keeps confirming while pending) |
| `SELLER_ONBOARDING` | cancelled, failed, expired or refunded | `/seller-package-checkout?status=cancelled` |
| `PACKAGE_PURCHASE` | cancelled, failed, expired or refunded | stored return path with `payment=cancelled&payment_provider=chapa` (banner: "Checkout cancelled · No payment was taken") |

When Chapa cannot be reached, the last stored status decides, so an unpaid payment
never bounces between the receipt and the return route.

### Receipt page `/payment/success?ref={txRef}`

Signed-in payer (or a manager of the company paid for) only. Shows the amount,
date (Addis Ababa time), our reference, Chapa's reference, the packages and one
next step: **Add your business details** (onboarding not yet used for a company),
**Open your seller dashboard** (already used), or **Continue to your packages**
(package purchase). Pending payments re-check every 4 seconds for about 2 minutes
and say "Please don't pay again"; payments under review say they will be activated
shortly. **Print receipt** prints the page. Data: `loadChapaReceipt`
(`lib/payments/chapa/receipt.ts`).

### Already paid

`POST /api/seller-onboarding/chapa` returns `409` with `code: "PAYMENT_RECEIVED"`
while a successful onboarding payment is unused; the payment page then continues
to business details instead of charging again. This avoids hosted-checkout HTML encoding of `&` separators. The
package status client also accepts legacy returns containing literal `&amp;`
separators so already-open checkouts can still reconcile. A successful
response contains `checkoutUrl` and `transactionReference`. Package names are
reduced to the characters Chapa accepts in checkout customization (letters,
numbers, spaces, `-`, `_`, `.`) before they are sent.

Purchases whose server-side ETB total exceeds Chapa's documented maximum of
9,999,999.99 ETB are rejected (compared in cents, so exactly 10,000,000.00 is rejected)
before any payment intent is reserved, with a structured `400`:

```json
{
  "error": "This purchase costs 1,388,888,875 ETB, which exceeds the Chapa transaction limit of 9,999,999.99 ETB. Pay by card or request a bank-transfer proforma invoice instead.",
  "code": "CHAPA_LIMIT_EXCEEDED",
  "amountEtb": 1388888875,
  "limitEtb": 9999999.99
}
```

`POST /api/seller-onboarding/chapa` returns the same shape. Clients read `code`
rather than parsing the message. `PaymentGuidanceDialog` / `PaymentGuidanceCard`
(`components/payment-guidance-dialog.tsx`) turn it into a recovery panel: card
checkout (when the package is card-eligible), bank transfer with a proforma
invoice (when a company exists, see [bank-transfer-api.md](./bank-transfer-api.md)),
or the sales desk. Other failures carry Chapa's own message or a generic one.

Chapa accepts customer emails up to 50 characters. Checkout sends the account
email, or the company email when the account email is too long; when neither
fits it returns `400` with `code: "CHAPA_EMAIL_UNSUPPORTED"` before any payment
intent is reserved.

When this environment requires live payments (see "Test and live mode") and
`CHAPA_SECRET_KEY` is a test key, both checkout endpoints return `503` and open
no checkout.

USD catalog prices are converted with the server exchange rate stored by
admins (`POST /api/admin/exchange-rate`, persisted on
`platform_commercial_policy.etbPerUsdRate`), so every server instance charges the
same ETB amount. Without a stored rate, `ETB_TO_USD_RATE` applies.

Each checkout also sends Chapa `meta.payment_reason` and one `meta.invoices`
line item, which appear on Chapa's receipt.

A company registered outside Ethiopia gets `403` (`Chapa and bank transfer are
only available to businesses registered in Ethiopia. Please pay by card.`), and a
Local Shop / Local B2B package for such a company gets `403` as well (2026-10-26).

## Test and live mode

Live payments are required on Vercel production deployments
(`VERCEL_ENV=production`) or wherever `CHAPA_REQUIRE_LIVE=true`;
`CHAPA_REQUIRE_LIVE=false` opts out. There:

- A `CHASECK_TEST` key is refused (no checkout, no verification).
- A verified payment must report `mode: "live"`. Anything else is held as
  `NEEDS_REVIEW` and grants no access.

Elsewhere a reported mode must match the configured key. The verified mode and
Chapa's fee (`charge`) are stored on the intent as `providerMode` and `providerFee`.

## Seller onboarding multi-package checkout

`POST /api/seller-onboarding/chapa` accepts the same server-owned `planIds`,
`marketIds`, and safe onboarding `destination` used by the seller journey. It
loads active `NewPkgPlan` rows, rejects overlapping coverage, snapshots their
commercial terms, converts the total to ETB server-side, persists the pre-company
payment intent, and returns Chapa's hosted URL.

The request must include `businessCountryCode: "ET"`. The API rejects Chapa
initialization for every other ISO country code even if a client bypasses the UI.

`GET /api/seller-onboarding/chapa?tx_ref=...` verifies ownership and settlement
and returns the receipt used by the business-details form. Company creation then
claims that payment once and activates all paid subscription snapshots in the
same transaction.

## Verify transaction

`GET /api/payments/chapa/verify/{txRef}` requires payment ownership or company
manager access. It reconciles Chapa against the stored amount, currency, and
reference, atomically activates a successful package payment, and returns a
normalized internal status.

Statuses are `CREATED`, `PENDING`, `SUCCEEDED`, `FAILED`, `CANCELLED`,
`NEEDS_REVIEW`, `EXPIRED`, and `REFUNDED`. `NEEDS_REVIEW` means Chapa reported a payment that
could not be fulfilled automatically (activation failed, or the verified amount,
currency, or reference did not match); an operator resolves it.
Unpaid hosted checkouts stay `PENDING`; their provider `reference` may remain
`null` until payment processing begins. A payment Chapa reports as failed or
cancelled is stored as `FAILED` or `CANCELLED` and is re-verified if Chapa is
asked again, so a later success still settles it.

## Callback

`GET|POST /api/payments/chapa/callback` is the `callback_url` sent to Chapa. It
accepts `trx_ref` or `tx_ref` from the query string (or JSON body for POST).
The request is unsigned, so it is treated only as a hint: the server verifies the
reference with Chapa and returns `{ "status": "<internal status>" }`. Unknown
references return `409`; Chapa outages and transient database errors return
`502`. A mismatched or unfulfillable payment returns `200` with status
`NEEDS_REVIEW`.

## Reconciliation sweep

`GET /api/cron/chapa-reconcile` requires `Authorization: Bearer <CRON_SECRET>`.
`vercel.json` schedules it every 5 minutes on production deployments. It:

- re-verifies up to 25 `CREATED`/`PENDING` checkouts older than 2 minutes and not
  checked in the last 5 minutes;
- after 24 hours with no outcome, cancels the hosted checkout at Chapa
  (`PUT /transaction/cancel/<tx_ref>`, recorded as `providerCancelledAt`) and
  marks it `EXPIRED`. If Chapa refuses the cancel, the expired intent keeps being
  re-verified for 72 hours so a late payment still settles;
- emails a reminder (once) to anyone whose seller-onboarding payment succeeded
  more than 24 hours ago without a workspace being created, and alerts admins.

Response: `{ success, checked, settled, closed, expired, needsReview, unclaimedReminders, errors }`.

## Webhook

`POST /api/payments/chapa/webhook` (logic in `lib/payments/chapa/webhook.ts`):

- **Signature.** `x-chapa-signature` (HMAC-SHA256 of the body, checked against
  the raw body and `JSON.stringify(body)`) makes the payload trusted. Without it,
  the static `chapa-signature` (HMAC of the secret itself) is accepted but the
  payload is untrusted. A present but wrong `x-chapa-signature` is rejected with
  `401`, even if `chapa-signature` matches.
- **Not ours.** Payout events and unknown `tx_ref`s are acknowledged with `200`
  and not stored, so Chapa does not retry them for 72 hours.
- **Payments.** Deduplicated audit event, then re-query Chapa and settle
  atomically (unchanged).
- **Refunds and reversals** (`charge.refunded`, `charge.reversed`). These are
  applied only when the payload is signed and matches the stored amount,
  currency and mode, or when Chapa's verify reports the refund. Applying one marks
  the intent `REFUNDED` and cancels the package it activated. The seller is
  notified (in-app and email) and admins are alerted. An unconfirmed refund notice
  only alerts admins.
- Mismatches return `200` (recorded for an operator); transient failures return
  `502` so Chapa retries.

## Fulfillment rules

- A dashboard package payment settles only the subscription row whose
  `checkoutSessionId` equals its `tx_ref`. Pending bank-transfer or card requests
  for the same plan are never activated by a Chapa payment.
- `paidAmount` on the subscription is recorded in the plan's own price and
  currency. The ETB amount actually charged is stored on the payment intent.

## Admin operations

All endpoints require an admin. Listing needs `REVENUE_VIEW`; actions need
`PAYMENT_MANAGE`. The UI is `/dashboard/payments`.

`GET /api/admin/payments/chapa?status=&page=&limit=&q=` lists the ledger.
`status` is one of `NEEDS_REVIEW` (unresolved), `UNCLAIMED` (paid onboarding with
no workspace), `PENDING`, `SUCCEEDED`, `REFUNDED`, `CLOSED`, or `ALL`. `q` searches
references, customer email, and company. The response includes `counts` for the
two attention queues.

`POST /api/admin/payments/chapa/{txRef}`:

| Body | Effect |
| --- | --- |
| `{ "action": "reverify" }` | Re-checks an unsettled payment. A `NEEDS_REVIEW` payment is re-run end to end (retry activation). |
| `{ "action": "resolve", "note": "…" }` | Operator sign-off. Removes it from the review/unclaimed queues and stops reminders. |
| `{ "action": "refund", "reason": "…", "amount"?: "1500.00", "revokeAccess"?: true }` | Calls Chapa `POST /refund/<tx_ref>`, then records the refund. Full refunds always cancel the package; partial refunds may keep it. Chapa's fee is not returned. |

Admins get a `PAYMENT_ALERT` notification whenever a payment is held for review,
refunded, or left unclaimed.
