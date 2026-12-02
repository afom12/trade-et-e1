# Chapa Payment Tests

## Unit (`npm run test:unit`)

Run with `DATABASE_URL` pointed at an isolated (or unreachable) database. The
suites stub Prisma, Chapa and email, and must never reach shared data.

| Suite | Covers |
| --- | --- |
| `unit/chapa-payment.test.ts` | initialize/verify client, receipt `meta`, cancel and refund calls, status mapping including refunds, live-mode guard, 9,999,999.99 limit, 50-character email fallback, webhook signature trust levels |
| `unit/chapa-reconcile.test.ts` | settlement, review holds, sweep expiry with Chapa cancel, unclaimed-onboarding reminder (sent once) |
| `unit/chapa-webhook-refund.test.ts` | unsigned, payout and unknown-reference deliveries; signed refunds revoking access; unconfirmed refund notices only alerting |
| `unit/chapa-package-checkout.test.ts` | locked checkout reuse, structured limit error |
| `unit/exchange-rate.test.ts` | database-backed rate, fallback, cache invalidation on save |
| `unit/purchase-policy.test.ts` | new / upgrade with pro-rated credit / renewal window and start date / refusals (same package, downgrade, scheduled renewal, free with paid access) |
| `unit/payment-duplicates.test.ts` | one open payment (resume, cancel at Chapa, refuse when uncancellable, never auto-close a bank transfer); activation refuses duplicates and late-changed upgrades |
| `unit/seller-onboarding-payment-guard.test.ts` | Become a seller: paid-but-unused blocks a new payment, resume, switch cancels Chapa, refuse when uncancellable |
| `unit/chapa-open-payment-recheck.test.ts` | quotes skip Chapa payments checked in the last 15 seconds; pay/cancel actions always re-check |
| `unit/marketplace-posting-upgrade-term.test.ts` | an upgrade counts posts from the replaced package's start (including chains); other packages from their own start |
| `unit/seller-country-markets.test.ts`, `unit/seller-country-e2e-verification.test.ts` | business country: Ethiopia gets all 5 marketplaces and Chapa/card/bank transfer; other countries the 3 cross-border marketplaces and card only; onboarding refuses local markets outside Ethiopia |
| `unit/chapa-package-checkout.test.ts`, `unit/bank-transfer-proforma.test.ts` (country cases) | Chapa and bank transfer refused (403) for a company registered outside Ethiopia, before any payment is reserved |
| `unit/chapa-reconcile.test.ts` (unpayable checkouts) | a test-mode checkout verified with the live key, or an unknown reference, closes as FAILED after 10 minutes; a just-opened one and a rejected API key close nothing |
| `unit/payment-duplicates.test.ts` (Chapa refuses cancel) | an older unpaid checkout is closed and stays re-checkable; a paid or recent one stays open; an identical checkout older than 30 minutes is replaced, not resumed |
| `unit/payment-duplicates.test.ts`, `unit/seller-onboarding-payment-guard.test.ts`, `unit/chapa-package-checkout.test.ts` (fresh checkout) | trying again never reuses an open Chapa link (closed first, fresh one opened); one Chapa reports paid is never closed and the new attempt is refused |
| `unit/chapa-checkout-tab.test.ts`, `unit/chapa-return-search.test.ts` | started checkout remembered per page and tab (2 h); Chapa reference read from the dashboard Return URL, also with `&amp;` |
| `unit/payment-duplicates.test.ts` (payer back from Chapa) | a just-cancelled checkout Chapa refuses to cancel is closed when the payer has left (stays re-checkable); a paid one stays open; without `payerLeft` a recent one stays open; onboarding resume path keeps the market query |
| `unit/payment-duplicates.test.ts` (buyer cancel) | an already-closed Chapa payment cancels cleanly; a received one is refused; a card checkout without a Stripe session can be cancelled |
| `unit/company-country-change.test.ts` | business country change: owner/admin only, locked once verified, cannot leave Ethiopia with a local package or an open Chapa/bank payment |
| `unit/seller-return-to.test.ts` | the way back after paying: only in-app pages, never another site or Packages; labels; Packages link keeps marketplace and page |
| `unit/sell-intent.test.ts` | Sell intent kept through sign-in: added to any page with its filters, unknown markets ignored, flag removed on arrival |
| `unit/chapa-checkout-tab.test.ts` | Chapa-tab waiting page: continues on any final status or 6 s after the tab closes, keeps polling while open, stops after 30 min |
| `unit/email-dev-safety.test.ts` | development email delivery disabled / redirected; production unchanged |

## Missed callback check

Pay a package with the callback URL unreachable (tunnel stopped), then open the
Packages page: the payment must show as active, not "Payment in progress", and
"Continue payment" must never lead to Chapa's "already paid" page.

## After Chapa (phone check, updated 2026-10-30)

Checkout opens in the same tab. On each entry point (Packages, company dashboard
Packages / Package Manager, "become a seller"):

1. Pay. After the receipt, Chapa returns to `/payment/success`: receipt, then
   **Add your business details** (new seller) or **Continue to your packages**.
2. Cancel on Chapa and tap **Go back** (or phone Back). The payment page shows
   "Payment was cancelled". **Try again** opens a fresh Chapa checkout, never
   "This payment has been cancelled by the user".
3. **Change packages** reopens the package step with the earlier choice.
4. After paying, try to pay again for the same packages: no second charge; the
   page continues to business details.

## Manual go-live check (test mode first, then live)

Run this on a public HTTPS deployment with its own database, never the shared
production database:

1. Buy a package with Chapa's test phone number. Confirm the package activates,
   the intent shows `providerMode = test` and a `providerFee`, and the webhook
   event is stored.
2. Replay the same webhook. Nothing changes (idempotent).
3. Leave a checkout unpaid for over 24 hours, or run the sweep with an old intent.
   It becomes `EXPIRED`, `providerCancelledAt` is set, and the Chapa link no longer
   accepts payment.
4. In **Admin → Payments**, refund the test payment. The package is cancelled, the
   seller gets an email and a notification, and the intent shows `REFUNDED`.
5. Pay during "become a seller" and don't finish the form. After 24 hours the
   sweep sends one reminder and it appears under **Unclaimed onboarding**.
6. With `CHAPA_REQUIRE_LIVE=true` and a test key, checkout returns `503`.
7. Switch to live keys and pay a small real amount. `providerMode = live`.

## Browser (e2e) tests

The Playwright specs create users, companies and admins, so they run against a
dedicated empty database, never the shared development copy:

1. Create it once on the development server (additive):
   `CREATE DATABASE tradet_e2e;`
2. Create `.env.test` from `sample.env.test` with `DATABASE_URL`/`DIRECT_URL`
   pointing at `tradet_e2e` (the name must contain `test` or `e2e`; the
   validator refuses anything else), the server at `http://127.0.0.1:3001`,
   and `EMAIL_DELIVERY="disabled"`.
3. `npm run db:test:push`, then for the payment flows:

```
npx playwright test tests/new-pkgcontroller.spec.ts tests/seller-package-journey.spec.ts   tests/seller-package-renewal.spec.ts tests/stripe-seller-checkout-ui.spec.ts   tests/onboarding.spec.ts tests/packages-and-leads.spec.ts tests/sign-in.spec.ts   --project=chromium --workers=1
```

Notes for writing these tests:

- API clients that already hold a session cookie must send an `Origin`
  header (`extraHTTPHeaders`), as browsers do; better-auth's CSRF check returns
  403 otherwise.
- The test database keeps every run's records. Scope counts to the run (unique
  names per run) instead of assuming an empty database; newly promoted admins
  are notified of every request still pending.
- The seller journey's markets depend on the seller country
  (`tests/helpers/seller-markets.ts` sets it and selects markets exactly).
- Admin first-visit guides open a dialog; mark them seen in the browser context.
- Clicks made before a page hydrates can be lost; retry with `toPass` until the
  expected state (URL, `aria-expanded`) is reached.
- Never fill a `datetime-local` input with milliseconds ending in 0: Chrome
  normalizes `.530` to `.53` and Playwright reports "Malformed value".
- Purchase transactions have a 20-second limit that includes waiting for the
  company lock; on the remote test database a run can occasionally exceed it.
