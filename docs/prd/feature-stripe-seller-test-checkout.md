# Stripe Seller Test Checkout

## Purpose

Provide a development-only payment gate between seller package selection and seller onboarding. The existing production package and AliExpress Stripe routes are intentionally unchanged.

## Behavior

- Authenticated sellers selecting a paid package are sent to a TradeEthiopia payment page containing Stripe Embedded Checkout during development.
- The browser remains on the TradeEthiopia origin; Stripe owns the embedded secure card fields.
- Package IDs, active state, price, and currency are loaded from the server-side package catalog; client-provided prices are never trusted.
- A successful Stripe test Checkout Session creates a signed, HTTP-only, one-hour onboarding grant and redirects to the selected onboarding form.
- The local-ecommerce and international-B2B onboarding forms require that grant during development.
- Cancelled or declined payments do not create a grant and do not unlock onboarding.
- One Checkout Session supports packages in one currency. Mixed ETB/USD carts must be purchased separately during this simulation phase.
- Checkout Session creation and Stripe.js download start in parallel. The embedded form mounts as soon as both finish, and a 20-second bounded loading state provides an in-place retry instead of spinning indefinitely.

## Production Boundary

The test endpoints return `404` in production regardless of environment configuration. No subscription record is activated and no production payment route is modified by this simulator.

## Status (2026-10-08)

No longer used by the Become-seller journey, and onboarding pages no longer require its grant. Real
package payment now happens after onboarding (see `docs/prd/new-pkgcontroller.md`). The page and
`/api/dev/seller-package-checkout` routes remain for development use only.
