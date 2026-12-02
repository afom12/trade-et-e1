# ArifPay Payment Testing

`unit/arifpay-payment.test.ts` covers sandbox endpoint/payload selection, verification by session UUID, live/test separation, exact amount/currency/nonce matching, and optional dedicated webhook HMAC behavior.

Run `node --import tsx --test unit/arifpay-payment.test.ts`, `npx tsc --noEmit`, and `npm run lint`.

Run the seller checkout browser coverage with the flags explicitly enabled: `$env:ARIFPAY_ENABLED='true'; $env:NEXT_PUBLIC_ARIFPAY_ENABLED='true'; npx playwright test tests/stripe-seller-checkout-ui.spec.ts --project=chromium --workers=1`.

Sandbox validation must also exercise a real hosted checkout and callback. Record the nonce, session ID, expected amount, final status, callback time, verification result, and package activation without recording keys or customer-sensitive data. Mocked tests alone do not prove settlement.

## Sandbox validation record

On 2026-11-03, session creation was exercised against the documented sandbox with normal TLS certificate verification enabled. ArifPay returned session `341D6F7FD687` for nonce `te-sandbox-1793707390220` and a hosted URL on `checkout.arifpay.org`. An immediate pre-payment verification lookup returned HTTP 404, so no fulfillment was attempted. Completing the hosted payment, receiving the callback, and confirming subscription activation remain the manual settlement portion of UAT.

A second end-to-end configuration audit on 2026-11-03 returned sandbox session `DC3BB8FFD1DE`, amount `10 ETB`, for nonce `te-e2e-1793707996391` using the documented fixed sandbox key and normal TLS verification. The documentation screenshot's `sk_test_arifpay_...` sample value was rejected with `API Key Not found` on both public sandbox and checkout paths. Use a genuine dashboard merchant key only with the merchant base URL and approval issued by ArifPay.

After removing the optional customer phone from the hosted-checkout payload, a fresh request with normal TLS verification returned session `DE83DE7FDFF8` on `checkout.arifpay.org`. This confirms session creation, payload validation, and hosted redirect generation; it does not prove payment settlement. A candidate cancellation call did not succeed in the public sandbox, so cancellation is deliberately not treated as supported until ArifPay confirms the current endpoint and contract.

## Manual sandbox UAT checklist

Use a deployed test environment or an HTTPS tunnel whose URL is configured as `NEXT_BASE_URL`. Keep the application and callback environment connected to the same test database.

1. Confirm the additive migration is deployed through `DIRECT_URL`, the two feature flags are true, the fixed public-sandbox key and URL are present, `ARIFPAY_REQUIRE_LIVE=false`, and `CRON_SECRET` is configured.
2. Start a package purchase and seller-onboarding purchase. Record only the local nonce, session ID, amount, purpose, and timestamps in the test evidence.
3. Complete a hosted sandbox payment. Confirm the success return reaches the configured public application URL and the server verifies the transaction with ArifPay.
4. Confirm the intent becomes `SUCCEEDED`, the provider reference and verification time are stored, and exactly one subscription is activated or claimed. Revisit the return URL and replay the callback to prove idempotency.
5. Exercise abandoned, failed, expired, delayed-callback, and duplicate-attempt paths. Confirm the five-minute reconciliation job resolves payments whose browser return or webhook was missed.
6. Simulate or arrange amount, nonce, currency, and live/test-mode mismatches. Confirm access is not granted and an admin review alert is produced.
7. Ask ArifPay to perform a sandbox reversal/refund and confirm the intent becomes `REFUNDED` and an admin alert is created. Do not promise automated customer-access revocation until the business policy is approved and tested.

## Production acceptance prerequisites

Obtain written confirmation from ArifPay for the merchant-specific production base URL, live API key approval, outbound IP allow-listing, callback-domain registration, webhook signature header and algorithm, retry schedule, cancellation/refund operations, supported payment methods, amount limits, rate limits, settlement schedule, fees, and support escalation path. Production remains blocked until a live low-value payment is verified end to end with `ARIFPAY_REQUIRE_LIVE=true` and the sandbox flags/credentials are absent.
