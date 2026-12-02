# Stripe Checkout Webhook Runbook

## Required Environment
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SIGNING_SECRET`
- `NEXT_BASE_URL` pointing at the public app origin used by Stripe redirects

The Stripe client is resolved lazily through `getStripe()` in `lib/stripe.ts`.
A missing `STRIPE_SECRET_KEY` therefore fails the individual Stripe request
(`/api/webhook`, `/api/packages/stripe`, `/api/ae/stripe` return 500) instead of
failing `next build`. Builds no longer require Stripe credentials, so confirm the
key is present in the deployed environment — a missing key now surfaces at
request time rather than at deploy time.

## Stripe Dashboard Setup
1. Add a webhook endpoint for `{NEXT_BASE_URL}/api/webhook`.
2. Subscribe the endpoint to `checkout.session.completed`.
3. Copy the endpoint signing secret into `STRIPE_WEBHOOK_SIGNING_SECRET`.

## Local Testing
Use the Stripe CLI to forward webhooks:

```bash
stripe listen --forward-to localhost:3000/api/webhook
```

Then use the printed `whsec_...` value as `STRIPE_WEBHOOK_SIGNING_SECRET`.

## Support States
### AliExpress Cart Checkout
- `PENDING`: Local checkout session exists, but Stripe has not confirmed payment.
- `PROCESSING`: Stripe payment succeeded and the webhook is recording payment/order state.
- `PAYMENT_FAILED`: Stripe completed the event without a successful PaymentIntent.
- `AE_FAILED`: Payment succeeded, but AliExpress order placement failed. Review `error`, confirm AliExpress token/connectivity, and replay the Stripe event after fixing the root cause.
- `COMPLETE`: Payment records and AliExpress order IDs were stored.

### Package Purchase
- Stripe Checkout metadata uses `flow=PACKAGE_PURCHASE`.
- A successful webhook creates or activates a `UserSubscription`.
- Seller packages require `companyId` metadata and activate against that company.
- Buyer packages omit `companyId` and activate against the signed-in user.
- The subscription `paymentReference` is `stripe:{paymentIntentId}` for support lookup.

## Package Manager card checkout (2026-10-08)

International (USD) packages use the same `/api/webhook` endpoint with metadata `flow = NEW_PKG_PURCHASE`.

- Also subscribe the endpoint to `checkout.session.expired` so abandoned card checkouts are closed and
  stop blocking new purchases.
- Apply migration `20261007120000_new_pkg_subscription_payment_method` before deploying; without it
  package-manager subscription queries fail on the missing `paymentMethod` column.
- **Paid but not active**: in Package Manager filter Pending; a "Card (Stripe)" row reading "Paid by card
  but auto-activation was blocked" has a `STRIPE_PAYMENT_NEEDS_REVIEW` event explaining why. Resolve the
  blocker (for example cancel the broader paid subscription), then approve with the stored
  `stripe:<pi_...>` reference, or reject and refund in the Stripe dashboard.
- **Pending card row never activates**: find the session in `checkoutSessionId` in the Stripe dashboard
  and re-send its `checkout.session.completed` event once the webhook is healthy (handler is idempotent).
