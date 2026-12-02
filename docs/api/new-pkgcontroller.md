# New pkgcontroller backend

API for the supplied TradeEthiopia pricing image. Uses company subscriptions and existing authentication/admin roles. Admins access it from **Package Manager** in the dashboard sidebar at `/dashboard/package-manager`. API prefix: `/api/new-pkgcontroller`; admin prefix: `/api/admin/new-pkgcontroller`.

The admin page has Packages, Requests & subscriptions, and Sales & revenue sections. It supports adding the default plans, creating/editing/archiving/restoring offers, reviewing requests with payment references and UTC timestamps, cancellation with a reason, and dated sales reports. All operations use this controller's admin endpoints and the existing server-side admin guard. The existing Packages and Subscriptions pages continue to operate separately.

## Catalog from the image

| Plan | Currency | Monthly | Six months | Annual | Product allowance |
|---|---|---:|---:|---:|---:|
| Free | ETB | 0, forever | — | — | 3 |
| Local B2B | ETB | 1,500 | 7,500 | 12,000 | 50 |
| Local Shop (B2C) | ETB | 2,500 | 12,500 | 20,000 | 200 |
| Africa B2B | USD | 49 | 249 | 449 | 150 |
| International B2B | USD | 79 | 399 | 699 | 300 |
| All Access | USD | 129 | 649 | 1,099 | 500 |

Each paid term is a separate editable offer, giving 16 initial records. Prices are the total price for that term, not multiplied monthly rates. No exchange conversion or recurring charge is performed.

Marketplace identifiers are restricted to `LOCAL_SHOP`, `LOCAL_B2B`, `AFRICA_B2B`, `GLOBAL_MARKET`, and `INTERNATIONAL_B2B`. Free and All Access cover all five. Arbitrary marketplace strings are rejected at API validation boundaries.

## User endpoints

| Method and path | Purpose |
|---|---|
| `GET /marketplaces` | Public marketplace IDs and supported service codes |
| `GET /?marketplace=LOCAL_B2B&marketplace=AFRICA_B2B` | Public active matching packages; `coversEntireSelection` identifies bundles |
| `POST /requests` | Owner/admin requests one or more plans for a company |
| `GET /subscriptions?companyId=...&status=ACTIVE` | Active members see company subscription history; optional effective-status filter |
| `GET /access?companyId=...&marketplace=LOCAL_B2B` | Active members see current approved services and listing allowances |
| `POST /access` | Checks a specific service; returns 200 if allowed, 403 otherwise |

Example package request:

```json
{
  "companyId": "company-id",
  "requestKey": "098fc82b-3ee9-4a2f-8af2-bf4e9f605bf9",
  "marketplaces": ["LOCAL_B2B", "AFRICA_B2B"],
  "planIds": ["local-monthly-plan-id", "africa-annual-plan-id"]
}
```

Use a fresh UUID for each new request. Retrying the same request returns the existing subscriptions (200); a new request returns 201. Reusing a key with different selections or a different requesting user returns 409. Plans must jointly cover the entire selection, must intersect the selection, and cannot overlap one another. An All Access or Free plan is selected by itself. A pending request blocks further overlapping requests until review.

Each requested plan becomes a separate pending subscription and can be reviewed independently. Snapshots preserve the requested name, price, currency, term, marketplaces, services, and allowance. Catalog edits cannot change these terms. Pending requests never grant services. Subscription responses include effective expiration, calculated at read time without needing a cron job.

Example service check:

```json
{ "companyId": "company-id", "marketplace": "LOCAL_B2B", "service": "RFQ_ACCESS" }
```

`GET/POST /access` are permission checks, not the underlying listing/RFQ operations. The server helper `requireNewPkgFeature(companyId, marketplace, service)` is the integration point for protected operations. Call it after authenticating and authorizing the actor on that company. Never trust a client's earlier permission-check response. The image's product limits are exposed as `listingAllowances`; bundle limits are shared across covered marketplaces. Resource creation must enforce counts transactionally when integrated.

## Admin endpoints

All endpoints require the existing admin role.

| Method and path | Purpose |
|---|---|
| `POST /seed` | Insert missing image-based offers; preserve all existing edits and archived rows |
| `GET /packages` | Paginated catalog including archived entries and subscription counts |
| `POST /packages` | Add an offer |
| `PATCH /packages` | Edit `{ "id": "...", "changes": { "price": 1600 } }` |
| `DELETE /packages?id=...` | Archive an offer; never physically delete history |
| `GET /subscriptions?status=PENDING` | Approval queue, customer/company identity, audit events |
| `PATCH /subscriptions` | Approve, reject, or cancel access |
| `GET /analytics?from=...&to=...&view=summary|payments&marketplace=...&planId=...&currency=...` | Gross revenue, sales, dated trends, package and marketplace coverage breakdowns |

`GET /admin/new-pkgcontroller/marketplaces` returns the five static definitions. `POST`, `PATCH`, and `DELETE` on that endpoint return `405`; marketplace definitions are not admin-created resources. Package CRUD remains available and accepts the five canonical marketplace identifiers.

Creating a package with an existing slug returns `409 Conflict`. The response distinguishes an active collision from an archived package and directs administrators to restore an archived package with **Show archived**.

Create fields: `slug`, 
ame`, `description`, `marketplaces`, `price` (number, maximum two decimal places), `currency` (`ETB`/`USD`), `termMonths` (0/1/6/12), `maxListings`, `services`, optional `isActive`. Only zero-priced plans can use a zero-month lifetime term. Unknown fields and service IDs are rejected. Updates validate the merged plan; `changes` may contain any subset of these fields.

Approval example:

```json
{
  "id": "subscription-id",
  "action": "APPROVE",
  "paidAmount": 1500,
  "paymentReference": "BANK-2026-001234",
  "paidAt": "2026-09-23T09:30:00Z",
  "note": "Payment checked against bank record"
}
```

Admin approval confirms an offline payment; this API does not collect payment. The amount must equal the snapshot price in its original currency. Positive payments require a unique reference and UTC payment time between request creation and approval. Free approvals use `paidAmount: 0` and require no payment reference. Only pending requests can be approved/rejected. Archived plans cannot be approved. Approval starts the term at the current UTC time, clamping month-end dates appropriately. The reference is unique across this new controller's subscriptions, not across legacy payment tables. A reused reference returns `409` with a message that names the reference (`Payment reference "…" is already recorded on another subscription…`). The approve, reject and cancel dialogs in Package Manager show server errors inside the open dialog (2026-10-14). Previously the error was hidden while a dialog was open, so the button seemed to do nothing.

Paid packages stack (since 2026-10-12). Approving or paying for a paid package keeps the company's other active paid packages, including another copy of the same plan, and starts its own fresh term. Seller post limits are the sum of all live packages covering the marketplace; when a package ends, its share drops. `GET /access` returns that sum as `maxListings`. A paid package replaces overlapping active Free plans atomically and records `REPLACED` audit events. A Free plan renews an overlapping Free plan but is refused (409) while paid access exists. Earlier `REPLACED` records are unchanged.

Reject/cancel: `{ "id": "...", "action": "REJECT", "note": "Reason" }` or action `CANCEL`. Only pending requests can be rejected; only effectively active subscriptions can be cancelled. A reason is required. Cancellation removes access immediately but is not a refund. Renewals are new requests, preserving sales history. Archiving a catalog offer prevents new requests/approvals but does not revoke already approved subscription snapshots.

## Analytics and pagination

`from` is inclusive and `to` exclusive; use ISO UTC timestamps. Defaults to the last 30 days, maximum 366 days. Optional `planId` applies to all metrics. Revenue uses confirmed `paidAt` and immutable `paidAmount`, excludes zero-priced activations, and remains recorded after cancellation/expiration. No refunds, taxes, net-revenue calculations, or currency conversion are implied.

- `byCurrency`: gross revenue, paid-sale count, average sale value, independently for ETB/USD.
- `byPackage`: snapshot package names, IDs, currency, sales count and revenue.
- `byMarketplaceCoverage`: the sold marketplace combination and currency; All Access is one bundle, not four duplicated sales.
- `daily`: UTC payment-day sales and revenue per currency.
- `sales`: paginated sales ledger with company/user IDs, company display name, user name/email, payment references, request/payment/approval timestamps and activation window.
- `requestStatuses`: stored statuses for requests created within the range (natural expiry may remain stored as ACTIVE; effective statuses are available from subscription endpoints).
- `activeSubscriptions`: currently active count, irrespective of the payment date range.

Package, subscription and sale lists accept `page` (default 1) and `limit` (default 25, maximum 100). Aggregate metrics always cover the full selected period, independent of the sales page. Monetary database values serialize as decimal strings. Errors use 400 for invalid input, 401/403 for auth/permissions, 404 for missing offers, and 409 for conflicts.

## Setup and verification

Apply the additive migration using the project's direct database URL, regenerate Prisma, then call the admin seed endpoint. No automatic database writes occur during public catalog reads. The migration has not been applied as part of implementation.

```sh
npx prisma migrate deploy
npx prisma generate
```

Before running deployment migrations, inspect all pending SQL per repository policy; do not apply destructive legacy migrations. See the [data-impact notes](../architecture/new-pkgcontroller.md).

Verification: 
px tsc --noEmit`, 
pm run lint`, 
pm run test:unit`, 
pm run db:migrations:check`. For the real API flow, configure `.env.test` with an isolated migrated database, run 
ode scripts/validate-test-database.mjs`, then 
px playwright test tests/new-pkgcontroller.spec.ts --project=chromium`. The test preserves unique fixture records and does not reset/delete data.

The new admin Package Manager is connected to this backend. Existing customer package pages, legacy admin package pages, Stripe checkout, legacy `UserSubscription` feature gates, and existing product/RFQ handlers have not been switched to it. Wiring those resource operations to the new helper and enforcing shared product usage is a separate integration step; the new API itself provides subscription activation and authoritative service authorization.

`GET /api/admin/new-pkgcontroller/packages?catalog=standard` returns all canonical billing offers for the six published packages, including archived offers, without pagination. Authentication and admin authorization are required. The default paginated endpoint remains available for historical subscription and report selectors.


Canonical catalog responses, create/update operations, and new request snapshots use the published package service sets and listing limits. Old stored catalog inclusions are normalized when read; editing persists the corrected values. Existing subscription snapshots and historical custom offers are unchanged.


GET /api/admin/new-pkgcontroller/packages?catalog=custom&page=1&limit=25 lists nonstandard offers, including archived offers, with a filtered total. Existing authenticated POST creates custom offers. The admin Delete button uses the existing DELETE endpoint, which sets isActive=false; Restore uses PATCH with isActive=true. No records are physically deleted.


Empty marketplace arrays in package create/update are rejected with: Select at least one marketplace for this package.


The catalog=custom package query now returns only active custom offers. Its total uses the same active filter. The default administrative listing still includes archived records for reporting.

## Seller purchase and payment channels (2026-10-08)

`GET /api/new-pkgcontroller` with no `marketplace` parameter returns the full
active catalog (used by `/mydashboard/seller/packages`). Each package includes
`paymentChannel`:

| `paymentChannel` | Rule | Purchase path |
|---|---|---|
| `FREE` | price is 0 | `POST /requests`; admin activates in Package Manager |
| `LOCAL` | paid, catalog currency `ETB` | Chapa charges ETB or Stripe converts and charges USD |
| `STRIPE` | paid, catalog currency `USD` | Stripe charges USD or Chapa converts and charges ETB |

### `POST /api/new-pkgcontroller/checkout`

Stripe checkout accepts every positive-price plan. Stripe always charges USD. For an ETB catalog
plan, the server converts the price with the current `ETB_TO_USD_RATE`, snapshots the catalog amount,
charged amount, and rate on the pending subscription, and validates the webhook against the USD
snapshot. Browser-supplied amounts and currencies are ignored.

Company owner/admin only. Body (strict): `{ companyId, planId, returnTo? }`.
`returnTo` must be a same-origin relative path; otherwise it falls back to
`/mydashboard/seller/packages`.

- Creates a `PENDING` subscription snapshot with `paymentMethod: "STRIPE"` and a
  `CHECKOUT_STARTED` event, then a hosted Stripe Checkout session (metadata
  `flow: NEW_PKG_PURCHASE`, `subscriptionId`). Returns `201 { subscriptionId, url }`.
- Re-requesting the same plan while its session is open returns `200` with the same `url`.
- A different unpaid card checkout for overlapping marketplaces is expired and closed as
  `REJECTED` ("Superseded by a new card checkout.").
- `400` a selected plan is free or invalid; `404` plan unavailable; `409` another request is pending for those
  marketplaces, the previous card payment already completed, a checkout is still being created,
  or replacement rules would refuse activation; `502` Stripe unavailable (pending row is closed).

Success redirect: `returnTo?payment=success&subscriptionId=<id>`; cancel: `returnTo?payment=cancelled`.

### Webhook (`POST /api/webhook`)

- `checkout.session.completed` with `flow = NEW_PKG_PURCHASE`: requires a succeeded
  PaymentIntent, matching session id, amount (minor units) and currency, then activates with the
  same replacement rules as admin approval. `paymentReference = stripe:<pi_id>`, actor
  `system:stripe`. Replays are idempotent.
- If activation is refused after payment, the payment is stored on the still-`PENDING` row with a
  `STRIPE_PAYMENT_NEEDS_REVIEW` event; the webhook returns 200 so Stripe does not retry.
- `checkout.session.expired`: the matching unpaid `PENDING` card subscription becomes `REJECTED`
  (event `CHECKOUT_CLOSED`).

**Webhook fallback (2026-10-09):** `reconcileNewPkgCheckouts(companyId)` re-reads each of the
company's unpaid `PENDING` card checkouts from Stripe and, when the session is `complete` + `paid`
for that company, runs the same idempotent `fulfillNewPkgCheckout`. It runs on
`GET /api/new-pkgcontroller/subscriptions` (the post-checkout status poll) and on the seller
Post Product page, so a paid package activates even when the webhook never arrives (e.g. local dev
without `stripe listen`). Failures are logged (`PACKAGE_STRIPE_RECONCILE_FAILED`), never thrown.

Admin subscription rows include `paymentMethod` (`MANUAL` | `STRIPE`) and `checkoutSessionId`.
Rejecting a pending `STRIPE` request also expires its Stripe session (best-effort).

This is separate from the development-only seller test checkout
(`/api/dev/seller-package-checkout`), which still activates nothing.

### Update: multi-package card checkout (2026-10-08)

`POST /api/new-pkgcontroller/checkout` now takes `{ companyId, planIds: string[1..5], returnTo? }`
(replacing `planId`). All plans must be active `STRIPE` (USD) plans that do not cover the same
marketplace twice. One pending subscription is created per plan, all linked to one Stripe Checkout
session (one line item each). Response: `{ subscriptionIds, url }`. Success redirect carries
`subscriptionId=<id1>,<id2>`. Stripe metadata: `flow`, `companyId`, `subscriptionIds`, `userId`.

The webhook activates every subscription linked to the session after checking the summed amount and
currency. Payment references are `stripe:<pi>` for one package, `stripe:<pi>:1..n` for several.

### `PATCH /api/admin/new-pkgcontroller/payments` (2026-10-08)

Permission `SUBSCRIPTION_APPROVE`. Corrects a recorded **local** payment from the Payment history
ledger (Edit button). Body (strict): `{ id, paymentReference?, paidAt? (ISO UTC), note }`; `note`
(reason) is required and at least one of reference/time must change.

- Amount is never editable (approval requires it to equal the package price snapshot).
- `409` for card (`STRIPE`) payments: Stripe-verified, read-only; the ledger shows "Verified by Stripe".
- `409` when the subscription has no recorded payment or the reference is used by another subscription.
- `400` when the received time is before the request or in the future, or nothing changed.
- Runs under the company lock with a row lock and records a `PAYMENT_EDITED` audit event with
  previous and new values. Analytics ledger rows now include `paymentMethod`.
### `DELETE /api/admin/new-pkgcontroller/payments` (2026-10-08)

Permission `SUBSCRIPTION_APPROVE`. Body (strict): `{ id, note }`, where `note` is the required reason.
This is a **soft delete** of a recorded local payment (project rule: no destructive deletes).

- Sets `paymentVoidedAt`, `paymentVoidedBy`, `paymentVoidReason`; clears `paymentReference` so the
  reference can be recorded again. The original reference, amount and time are kept in a
  `PAYMENT_VOIDED` audit event (action `PAYMENT_DELETED`).
- Deleted payments are excluded from the Payment history ledger and every revenue figure.
- Package access is unchanged; cancel the subscription separately if it was never paid.
- Idempotent for an already-deleted payment. `409` for card (`STRIPE`) payments (refund in Stripe)
  or when there is no recorded payment. Editing a deleted payment returns `409`.
Update (2026-10-08): edit and delete treat a payment as a card payment when `paymentMethod = STRIPE` **or** its reference starts with `stripe:`. Card payments recorded before the `paymentMethod` column existed defaulted to `MANUAL`, so they are still protected and show "Verified by Stripe" in the ledger.

Update (2026-10-08, later): `DELETE /payments` now accepts **card (Stripe) payments too**; every Payment history row has a Delete button. It is still a soft delete. Card payments keep their `stripe:` reference (a real charge id must never be reused) and the audit event records `cardPayment: true`. Deleting does not refund Stripe; refund in the Stripe dashboard. Editing card payments remains blocked (`409`).

### Update: Chapa and Stripe checkout selection (2026-10-20)

Seller package checkout and pending package payments allow sellers to choose their payment method:
- **Chapa (Telebirr & Local Cards)**: Handled via `/api/payments/chapa/initialize`. Supports both legacy `servicePackage` and `newPkgPlan` packages. Payment in ETB (converting USD if needed) redirects to Chapa hosted checkout and activates the seller subscription upon webhook or return verification.
- **Stripe (International Cards)**: Handled via `/api/new-pkgcontroller/checkout`. Redirects to Stripe hosted checkout for international credit/debit card processing.
- When clicking "Proceed to Payment" for a pending package or choosing an online package from the catalog, a Payment Method selection modal prompts the seller to choose between Chapa and Stripe instead of immediately assuming Stripe.

## Gateway and currency rule

Every paid plan can be paid two ways, regardless of its catalog currency:

- **Chapa charges ETB** (local payments). USD plans are converted at the shared server rate.
- **Stripe charges USD** (international cards). ETB plans are converted at the same rate.

Free plans still go through the admin request. Above Chapa's 9,999,999.99 ETB
limit, the seller pays in USD or asks for a bank-transfer proforma invoice.

**Business country (2026-10-26).** Chapa and bank transfer are only for
companies registered in Ethiopia; any other company pays by card, and only for
Africa B2B, Global Market and International B2B. `POST /checkout`,
`POST /requests` (paid plans), `POST /api/payments/chapa/initialize`,
`POST /api/payments/bank-transfer`, `POST /api/company/packages/request`, the
legacy `POST /api/packages/stripe` and `POST /api/seller-onboarding/checkout`
(by its `businessCountryCode`) return `403` otherwise, with
`"Local Shop and Local B2B packages are only available to businesses registered in Ethiopia."`
or `"Chapa and bank transfer are only available to businesses registered in Ethiopia. Please pay by card."`
`GET /api/packages/checkout-context` now returns each company's `countryCode`.
See `docs/prd/feature-package-purchase-policy.md`.

`GET /api/new-pkgcontroller` returns `checkoutAmounts` on each plan:
`{ chapaEtb, chapaAvailable, stripeUsd }`, or `null` for free plans. The seller
dashboard's checkout sheet shows these exact amounts on its Chapa (and ArifPay)
and Card choices, and on the pay button. An unpaid card checkout no longer blocks paying for any paid
plan; paying again resumes or replaces it.

The legacy `POST /api/packages/stripe` also always charges USD. Its `currency`
field is accepted for older clients but ignored.

## Purchase quotes and open payments

Rules: `docs/prd/feature-package-purchase-policy.md`. Implementation:
`lib/new-pkgcontroller/purchase-policy.ts` (decision), `open-payments.ts`
(one open payment), `activation.ts` (`confirmPurchaseAtActivation`).

`GET /api/new-pkgcontroller/quotes?companyId=` (any active company member)
returns, for every active plan, what buying it means now, plus open payments:

```json
{
  "quotes": {
    "<planId>": {
      "planId": "…",
      "kind": "NEW | UPGRADE | RENEWAL",
      "blocked": null,
      "replaces": [{ "id": "…", "planName": "…", "endDate": "…", "creditEtb": 1500 }],
      "creditEtb": 1500,
      "startsAt": null,
      "listPrice": { "amount": 129, "currency": "USD" },
      "amounts": { "chapaEtb": 14625, "stripeUsd": 117, "chapaAvailable": true }
    }
  },
  "openPayments": [{ "gateway": "CHAPA | STRIPE | MANUAL", "id": "…", "planIds": ["…"], "planNames": ["…"], "amount": "…", "currency": "ETB", "createdAt": "…" }]
}
```

`blocked` is `{ code, message, availableFrom? }` with code `ALREADY_ACTIVE`,
`NOT_AN_UPGRADE`, `RENEWAL_SCHEDULED`, `CREDIT_COVERS_PRICE` or
`FREE_WITH_PAID_ACCESS`.

`POST /api/new-pkgcontroller/open-payments/cancel` (company owner/admin)
`{ companyId, gateway, id }` closes an unpaid card or Chapa checkout, or
withdraws a pending bank-transfer request (state `PENDING → CANCELLED`, action
`WITHDRAW`; admins are alerted). Paid payments are never cancelled (`409`).
Since 2026-10-26: a Chapa payment already closed (for example by the re-check
that runs first) returns `{ cancelled: true }`; a card checkout listed as
`pending:<subscriptionId>` (its Stripe session was never created) can be
cancelled too. When Chapa refuses to cancel a checkout (for example the payer
already cancelled it on Chapa's page, which verify still reports as pending), a
checkout older than 10 minutes that Chapa confirms unpaid is closed here; a
recent one or one Chapa reports as paid stays open (`409 PAYMENT_IN_PROGRESS`).
Paying with Chapa again never resumes an open Chapa checkout (2026-10-30): it is
closed first (the payer is on our page, not Chapa's) and a fresh one is opened; one
Chapa reports as paid is never closed.

Checkout (`POST /api/new-pkgcontroller/checkout`), Chapa
(`POST /api/payments/chapa/initialize`), requests and bank transfer all apply the
same quote; a blocked purchase returns `409` with the reason. Upgrade rows are
priced net of the credit (`price`), with `catalogPrice`, `purchaseKind`,
`replacesSubscriptionIds`, `upgradeCredit` and `scheduledStartAt` recorded.

## Admin overview: `GET /api/admin/dashboard-stats` (package figures)

Admin only (`requireAdminApi`). The `packages` object covers both package
systems:

| Field | Meaning |
| --- | --- |
| `activeCount` | Active legacy subscriptions + Package Manager packages granting access now (scheduled renewals excluded). |
| `pendingCount` | Legacy `PENDING` subscriptions + Package Manager `PENDING` bank-transfer/free requests (`paymentMethod: MANUAL`). Card checkouts awaiting payment are not counted. |
| `totalActiveRevenue`, `byTrack` | Legacy only, valued at the package's current catalog list price in ETB. |
| `legacyActiveCount` | Active legacy subscriptions. |
| `packageManager.activeCount` | Active Package Manager packages. |
| `packageManager.pendingReviewCount` | Package Manager requests awaiting an admin decision. |
| `packageManager.activeRevenueByCurrency` | Amount actually paid for the active packages (`paidAmount`, else the checkout price snapshot), per currency, e.g. `{ "ETB": 15000, "USD": 40 }`. Voided payments count as 0. Currencies are never added together. |
| `packageManager.activeByMarketplace` | Active packages per marketplace; a multi-marketplace package counts in each. |

The admin **Report Analysis** page shows these as three cards: Package
Manager (paid, per currency), By marketplace, and Legacy service packages
(list price).
