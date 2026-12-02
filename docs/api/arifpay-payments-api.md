# ArifPay Payments API

> **Switched off for new checkouts (2026-11-10).** Both `POST` checkout-start endpoints below return `503` `{ error, code: "PROVIDER_DISABLED" }`. Verify, return, webhook, reconcile and onboarding-claim endpoints still work for existing payments. See `docs/runbooks/arifpay-payment-gateway.md`.

All checkout inputs are authenticated and server-authoritative. The browser sends package/company identifiers; the server loads pricing and eligibility.

`POST /api/payments/arifpay/initialize` accepts `{ packageId, companyId, returnTo?, phone? }`. The user must be an active owner/admin. Success returns `{ checkoutUrl, nonce, sessionId }`.

`GET /api/payments/arifpay/verify/{nonce}` is authenticated and limited to the intent owner or a manager of the owning company. It verifies with ArifPay and returns the normalized state.

`GET /api/payments/arifpay/return/{nonce}` is the hosted-checkout return target. It never trusts the browser return as proof of payment; it reconciles and redirects to the stored safe path.

Seller onboarding uses `POST /api/seller-onboarding/arifpay` to create or resume a checkout and `GET /api/seller-onboarding/arifpay?nonce=...` to load the verified receipt. A successful return appends `arifpay_nonce` to the stored onboarding destination; company creation accepts that nonce, verifies it server-side, and claims it atomically while granting the paid subscriptions.

`POST /api/payments/arifpay/webhook` accepts ArifPay's raw JSON notification. If `ARIFPAY_WEBHOOK_SECRET` is configured, HMAC-SHA256 is required. Otherwise the callback is accepted only as an untrusted reconciliation trigger; fulfillment still requires server verification.

`GET /api/cron/arifpay-reconcile` requires `Authorization: Bearer $CRON_SECRET` and checks pending/expired intents in bounded batches.

Open ArifPay payments appear in the Package Manager alongside other providers. Before any close attempt, the server reconciles the session so a paid session is never discarded. The public sandbox did not accept the candidate session-cancellation operation during the 2026-11-03 audit, so open ArifPay sessions remain visible until they are paid or expire; the application does not falsely mark them cancelled locally. Verified reversals are persisted as `REFUNDED` and create an admin payment alert.

Checkout creation and UI exposure are independently disabled unless `ARIFPAY_ENABLED=true` and `NEXT_PUBLIC_ARIFPAY_ENABLED=true`.

For Ethiopian companies, the seller dashboard Package Manager payment dialog exposes ArifPay alongside Chapa and Stripe. It calls the same authenticated `POST /api/payments/arifpay/initialize` endpoint and redirects only to the server-returned hosted checkout URL.
