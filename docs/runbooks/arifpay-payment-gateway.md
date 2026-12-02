# ArifPay Payment Gateway Runbook

## Current status: switched off (2026-11-10)

New ArifPay checkouts are switched off in code (`NEW_CHECKOUT_PROVIDERS.ARIFPAY = false` in `lib/payments/checkout-providers.ts`), whatever the `ARIFPAY_ENABLED` flags say. Payment options are Chapa (ETB, Ethiopian businesses) and Stripe (USD card, everyone).

- `POST /api/payments/arifpay/initialize` and `POST /api/seller-onboarding/arifpay` return `503` with `code: "PROVIDER_DISABLED"`.
- ArifPay is no longer in `getPaymentGatewaysForCountry`, and the pay buttons are hidden.
- Still running, so nobody who already paid loses access: verify, return, webhook, `/api/cron/arifpay-reconcile`, onboarding claims of paid nonces, and the payment ledger.
- No tables or rows were removed.

To turn it back on, set `ARIFPAY: true` in that file and follow the rollout steps below.

## Sandbox rollout

1. Review the migration SQL and data-impact note, then apply it through `DIRECT_URL` only.
2. In a non-production environment set `ARIFPAY_ENABLED=true`, `NEXT_PUBLIC_ARIFPAY_ENABLED=true`, `ARIFPAY_API_KEY=arif-sandbox-portal-key`, `ARIFPAY_API_URL=https://gateway.arifpay.org`, and `ARIFPAY_REQUIRE_LIVE=false`. ArifPay's public sandbox requires that fixed portal key; a dashboard-generated merchant key must instead be paired with the merchant base URL and access approval issued by ArifPay.
3. Customer phone is intentionally omitted from hosted-checkout session creation. It is optional, the hosted page collects payer details, and ArifPay's sandbox rejects some otherwise valid company phone formats with a generic `Validation Error`.
4. Set `NEXT_BASE_URL` to the environment's public HTTPS deployment so callbacks do not use a request-controlled host. For local end-to-end testing, use an HTTPS tunnel and set `NEXT_BASE_URL` to that tunnel; otherwise ArifPay returns to the deployed site rather than the local browser session.
5. Set a long random `CRON_SECRET`. Vercel runs `/api/cron/arifpay-reconcile` every five minutes; verify the deployment sends `Authorization: Bearer $CRON_SECRET` and receives HTTP 200.
6. Test success, failure, cancellation, duplicate nonce, expiry, delayed/missed webhook, reconciliation, mismatch, refund/reversal, and duplicate-payment cases.
7. Confirm the ledger, package activation, and the paid-but-unfulfilled admin alert.

## Production rollout and rollback

ArifPay does not publish a universal production host. Obtain the merchant-specific IP-whitelisted URL and live key. Set `ARIFPAY_REQUIRE_LIVE=true` and the issued `ARIFPAY_API_URL`; sandbox keys are rejected in production. Deploy dark, then enable a limited cohort before broad exposure.

To stop new attempts, set both feature flags false. Keep webhook and reconciliation routes deployed so existing attempts can settle. Never delete payment rows or disable late-payment reconciliation during rollback.

Before live approval, ask ArifPay to confirm the production URL/IP process, webhook signing algorithm, `mode`/`test` fields on verify responses, current refund/cancellation support, merchant amount limits, payment methods, webhook retries, and rate limits. This integration does not advertise refund or cancellation without documented support.
