# Stripe Seller Test Checkout API

> **Superseded (2026-10-14):** `/seller-package-checkout` now uses the production seller onboarding checkout. See [seller-onboarding-payment.md](../runbooks/seller-onboarding-payment.md) and [seller-onboarding-checkout-api.md](../api/seller-onboarding-checkout-api.md). The `/api/dev/seller-package-checkout` routes below are no longer called by the app.

These endpoints exist only when `NODE_ENV` is not `production`. They always return `404` in production.

## `POST /api/dev/seller-package-checkout`

Requires an authenticated session.

```json
{
  "planIds": ["catalog-plan-id"],
  "marketIds": ["local_market"],
  "destination": "/onboarding/local-ecommerce?callbackUrl=/mydashboard/seller/post-product"
}
```

The server validates active catalog plans and returns an embedded Checkout `clientSecret` plus the test publishable key. Mixed-currency selections return `400`.

## `GET /api/dev/seller-package-checkout/complete`

Stripe redirects here with `session_id`. The endpoint retrieves the test Checkout Session server-side, verifies the paid status and authenticated user, creates a signed one-hour onboarding cookie, and redirects to the allow-listed onboarding destination.
