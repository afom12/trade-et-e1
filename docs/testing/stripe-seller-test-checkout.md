# Stripe Seller Test Checkout Testing

> **Superseded (2026-10-14):** `/seller-package-checkout` now uses the production seller onboarding checkout. See [seller-onboarding-payment.md](../runbooks/seller-onboarding-payment.md) and [seller-onboarding-checkout-api.md](../api/seller-onboarding-checkout-api.md). The `/api/dev/seller-package-checkout` routes below are no longer called by the app.

Automated unit coverage verifies that the feature cannot be enabled in production and that onboarding grants reject expiry and tampering.

Interactive Stripe testing requires real Stripe test secret and publishable keys plus an authenticated test user. Verify that the embedded form stays on the TradeEthiopia origin, along with success, decline, insufficient-funds, cancellation, mixed-currency rejection, and direct onboarding access without a grant.

The browser UI test intercepts Stripe.js and the isolated session endpoint to verify that both load in parallel and that the embedded form mounts after both complete. It does not submit card data or modify database records.

The existing `/api/packages/stripe` and `/api/webhook` behavior must remain unchanged.

## Seller onboarding payment coverage (2026-10-14)

- `unit/seller-onboarding-journey.test.ts`: splitting the cart by payment channel, the Stripe return path, the onboarding destination allow-list, and the session-id format.
- `tests/stripe-seller-checkout-ui.spec.ts`: the embedded form mounts from `/api/seller-onboarding/checkout`, and a cancelled payment can be retried with the same selection.
- `tests/onboarding.spec.ts`: a paid session shows **Payment received**, the session id is removed from the URL, and submitting sends `checkoutSessionId` and opens `/mydashboard/seller`.
- Manual (Stripe test keys): the full Sell modal → `4242…` payment → form → dashboard flow, after which Packages shows the plan as ACTIVE. Also check that a mixed USD + ETB cart leaves the ETB plan PENDING.
