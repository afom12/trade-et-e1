# Stripe Seller Test Checkout Runbook

> **Superseded (2026-10-14):** `/seller-package-checkout` now uses the production seller onboarding checkout. See [seller-onboarding-payment.md](../runbooks/seller-onboarding-payment.md) and [seller-onboarding-checkout-api.md](../api/seller-onboarding-checkout-api.md). The `/api/dev/seller-package-checkout` routes below are no longer called by the app.

## Setup

Rotate any Stripe secret exposed in chat or logs. Put the replacement only in `.env.local`:

```env
STRIPE_TEST_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
NEXT_BASE_URL="http://localhost:3000"
```

Restart the development server after changing environment variables. If `STRIPE_TEST_SECRET_KEY` is omitted, the isolated flow can use `STRIPE_SECRET_KEY`, but it still refuses any key that does not begin with `sk_test_`. The test publishable key initializes Stripe Embedded Checkout in the browser.

## Test Cards

- Success: `4242 4242 4242 4242`
- Generic decline: `4000 0000 0000 0002`
- Insufficient funds: `4000 0000 0000 9995`
- 3DS authentication: `4000 0025 0000 3155`
- Use any future expiry and any three-digit CVC.

## Expected Flow

1. Sign in and open the seller package selector.
2. Select packages from one currency and choose **Continue to Payment**.
3. Complete the embedded Stripe Checkout form without leaving TradeEthiopia.
4. Confirm the browser returns to the seller onboarding form.
5. Repeat with a decline card and confirm onboarding remains locked.

If loading exceeds 20 seconds, use **Retry payment form**. The retry remains on TradeEthiopia, preserves the package selection, and requests a fresh test Checkout Session.

No webhook is required for this isolated simulator: the completion endpoint retrieves and verifies the Checkout Session directly from Stripe. A durable production payment workflow must use the existing signed-webhook architecture.

## Missing publishable key (2026-10-08)

If neither `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` nor `STRIPE_TEST_PUBLISHABLE_KEY` holds a `pk_test_` key,
`POST /api/dev/seller-package-checkout` creates a hosted Checkout Session and returns `{ url }`; the
payment page redirects to Stripe instead of mounting the embedded form. Success returns through the
same `/api/dev/seller-package-checkout/complete` verification; cancel returns to
`/mydashboard/buyer?payment=cancelled`. Add a `pk_test_` key and restart the dev server to use the
embedded form again.