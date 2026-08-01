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
