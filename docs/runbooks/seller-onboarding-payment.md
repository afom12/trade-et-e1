# Seller Onboarding Payment Runbook

New sellers pay for card (USD) packages **before** they fill in their business details. The paid
Stripe session is claimed when the business details form creates the company. Then the seller goes
straight to the seller dashboard. API details are in
[seller-onboarding-checkout-api.md](../api/seller-onboarding-checkout-api.md).

## Configuration

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Creates and verifies the Checkout Session (`sk_test_` locally, `sk_live_` in production) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional. When it is in the same mode as the secret key, the payment form is embedded on TradeEthiopia. Otherwise the hosted Stripe page is used |
| `NEXT_BASE_URL` / `NEXT_PUBLIC_APP_URL` | Origin Stripe returns to |

No webhook is needed for activation. The claim reads the session directly from Stripe, and the
webhook ignores the `SELLER_ONBOARDING_PURCHASE` flow.

## Expected flow

1. Signed out, or signed in without a company: open **Sell / Become a Supplier**, choose markets and
   packages, then **Review**.
2. If the cart has a USD package, **Continue to payment** opens `/seller-package-checkout`. Pay with
   `4242 4242 4242 4242`.
3. Stripe returns to `/onboarding/...`. The form shows **Payment received** and the package names.
4. Fill in the required fields and choose **Continue to seller dashboard**. The dashboard opens, and
   Packages shows the paid package as ACTIVE.
   - ETB packages from the same cart appear as PENDING, waiting for admin approval.
5. For a cart with only ETB or free packages, the payment step is skipped (**Continue to business
   details**).

Cancelling on the hosted page returns to `/seller-package-checkout?status=cancelled`. **Pay now**
starts a new session and keeps the same selection.

## Support cases

- **Paid but never finished the form.** The paid session id is kept in the browser
  (`trade_et_seller_paid_checkout`). When the seller reopens the onboarding page in the same browser,
  the payment is still claimed. Otherwise, find the payment in Stripe (metadata
  `flow=SELLER_ONBOARDING_PURCHASE`, `userId`). Then either have the seller finish onboarding and
  activate the package in Package Manager, or refund the payment in Stripe.
- **"Payment does not match current package prices".** The price changed between payment and
  claim. The subscriptions are PENDING with the Stripe reference recorded and a
  `STRIPE_PAYMENT_NEEDS_REVIEW` event. Approve them in Package Manager, or refund.
- **"This payment has already been used"**: expected for a double submit. The first submit created
  the workspace.
- **Seller already has a company**: the checkout API refuses with `409`. The seller buys from
  `/mydashboard/seller/packages`.

## Superseded

The `/api/dev/seller-package-checkout` simulator
([stripe-seller-test-checkout.md](./stripe-seller-test-checkout.md)) is no longer used by the
payment page.
