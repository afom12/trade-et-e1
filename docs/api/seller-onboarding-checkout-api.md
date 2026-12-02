# Seller Onboarding Checkout API

Card payment for packages that a new seller picks before their company exists. It is used by the
Become-seller journey: **Packages → Payment → Business details → Seller dashboard**.

Only USD packages (payment channel `STRIPE`) are paid here. ETB packages are paid locally and approved
by an admin. Free packages need no payment. Both are filed as pending requests when the company is
created (see [onboarding-api.md](./onboarding-api.md)).

## `POST /api/seller-onboarding/checkout`

Requires a signed-in user who does **not** have an active company membership yet.

```json
{
  "planIds": ["catalog-plan-id"],
  "marketIds": ["international_b2b"],
  "destination": "/onboarding/international-b2b?streams=international_b2b,africa_regional"
}
```

The server checks the following:

- every plan is active and is paid by card (USD, price > 0)
- every plan uses the same currency
- no two plans cover the same marketplace
- `destination` is an `/onboarding/...` path on this site

It then creates a Stripe Checkout Session with metadata
`{ flow: "SELLER_ONBOARDING_PURCHASE", userId, planIds }`. Stripe returns the user to
`<destination>?checkout_session={CHECKOUT_SESSION_ID}`.

Chapa onboarding checkouts (`POST /api/seller-onboarding/chapa`) return through
`/api/payments/chapa/return/{txRef}` (see `chapa-payments-api.md`): paid goes to
`<destination>?chapa_tx_ref=…`, unpaid back to `/seller-package-checkout?status=cancelled`.

`GET /api/user/seller-status` also returns `onboardingResumePath`: the
business-details page for a paid Chapa onboarding payment no company has used
yet, or `null`. The Sell journey and the onboarding form use it to resume
instead of selling the packages again.

Responses:

| Status | Body |
| --- | --- |
| `201` | `{ "clientSecret", "publishableKey" }` (embedded checkout), or `{ "url" }` (hosted checkout) |
| `400` | Validation error, a local/free plan, or mixed currency / overlapping plans |
| `401` | Not signed in |
| `404` | A plan is unavailable |
| `409` | The user already has a seller workspace. They buy from `/mydashboard/seller/packages` instead |
| `502` | Stripe could not create the session |

Embedded checkout is used only when `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is in the same mode (test or
live) as `STRIPE_SECRET_KEY`. Otherwise the hosted page is used. Its cancel URL is
`/seller-package-checkout?status=cancelled`.

## `GET /api/seller-onboarding/checkout?session_id=cs_...`

Requires a signed-in user. Retrieves the session from Stripe and returns the receipt the business
details form shows. It only does this when the session is `complete`, `paid`, uses this flow, and
belongs to the user.

```json
{
  "sessionId": "cs_test_...",
  "claimed": false,
  "amountTotal": 49,
  "currency": "USD",
  "packages": [{ "id": "...", "name": "International Starter", "price": 49, "currency": "USD", "marketplaces": ["INTERNATIONAL_B2B"] }]
}
```

`claimed: true` means a company has already been created with this payment.

| Status | Meaning |
| --- | --- |
| `400` | Malformed session id |
| `402` | Payment not completed |
| `403` | Session belongs to another user or flow |

## Claiming the payment

The session is claimed by `POST /api/onboarding/company` with `checkoutSessionId`. In one transaction,
serialized per user, the server does the following:

1. Creates the company and the OWNER membership.
2. Creates one `new_pkg_subscriptions` row per paid plan (`paymentMethod = STRIPE`,
   `checkoutSessionId` = the session).
3. Activates the rows with payment reference `stripe:<payment_intent>` (or `...:n` for several
   packages).

A session can be claimed once. A second claim returns `409`.

If the amount paid no longer matches the current package prices, the rows stay `PENDING` with the
payment recorded and a `STRIPE_PAYMENT_NEEDS_REVIEW` audit event. An admin resolves them in Package
Manager.

The Stripe webhook ignores this flow. Activation happens only through the claim above.
