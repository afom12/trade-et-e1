import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Prisma } from "../app/generated/prisma/client";
import {
  ArifpayConfigurationError,
  assertArifpayKeyAllowed,
  checkArifpayWebhookSignature,
  createArifpaySession,
  fetchArifpaySession,
  getArifpayConfig,
  interpretArifpayVerification,
  resolveArifpayReturnDestination,
} from "../lib/payments/arifpay";

const originalFetch = globalThis.fetch;
const saved = Object.fromEntries([
  "ARIFPAY_ENABLED", "ARIFPAY_API_KEY", "ARIFPAY_API_URL", "ARIFPAY_WEBHOOK_SECRET", "ARIFPAY_REQUIRE_LIVE", "VERCEL_ENV",
].map(key => [key, process.env[key]]));

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test("ArifPay client", async (t) => {
  await t.test("uses the documented sandbox session endpoint and request shape", async () => {
    process.env.ARIFPAY_API_KEY = "arif-sandbox-portal-key";
    process.env.ARIFPAY_ENABLED = "true";
    delete process.env.ARIFPAY_API_URL;
    let request: { url?: string; body?: Record<string, unknown> } = {};
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), body: JSON.parse(String(init?.body)) };
      return Response.json({ error: false, msg: "Success", data: {
        sessionId: "session-1", paymentUrl: "https://gateway.arifpay.org/pay/session-1", totalAmount: 10,
      } });
    };
    await createArifpaySession({
      nonce: "te-test-123", amount: 10, currency: "ETB", email: "buyer@example.com", phone: "+251912345678",
      items: [{ name: "Package", price: 10, quantity: 1 }],
      cancelUrl: "https://trade.example/cancel", errorUrl: "https://trade.example/error",
      notifyUrl: "https://trade.example/webhook", successUrl: "https://trade.example/success",
    });
    assert.equal(request.url, "https://gateway.arifpay.org/api/sandbox/c2b/session");
    assert.equal(request.body?.amount, 10);
    assert.equal(request.body?.nonce, "te-test-123");
    assert.equal("beneficiaries" in request.body!, false);
    assert.equal("phone" in request.body!, false);
  });

  await t.test("verifies by session UUID through the documented verify endpoint", async () => {
    process.env.ARIFPAY_API_KEY = "arif-sandbox-portal-key";
    process.env.ARIFPAY_ENABLED = "true";
    let url = "";
    globalThis.fetch = async input => {
      url = String(input);
      return Response.json({ error: false, data: { sessionId: "session/1", transactionStatus: "PENDING" } });
    };
    await fetchArifpaySession("session/1");
    assert.equal(url, "https://gateway.arifpay.org/api/verify/transaction?uuid=session%2F1");
  });
});

test("ArifPay configuration and verification safety", () => {
  assert.throws(
    () => getArifpayConfig({ ARIFPAY_ENABLED: "true", ARIFPAY_API_KEY: "live-key", ARIFPAY_REQUIRE_LIVE: "true" }),
    /ARIFPAY_API_URL is required/,
  );
  assert.throws(
    () => assertArifpayKeyAllowed("arif-sandbox-portal-key", { VERCEL_ENV: "production" }),
    ArifpayConfigurationError,
  );
  assert.equal(getArifpayConfig({ ARIFPAY_ENABLED: "true", ARIFPAY_API_KEY: "arif-sandbox-portal-key" }).apiUrl, "https://gateway.arifpay.org");

  const intent = { nonce: "te-test-123", amount: new Prisma.Decimal("10.00"), currency: "ETB" };
  assert.deepEqual(interpretArifpayVerification(intent, {
    sessionId: "session-1", nonce: "te-test-123", totalAmount: 10, currency: "ETB",
    transactionStatus: "SUCCESS", reference: "ARIF-1", mode: "test",
  }, { expectedMode: "test" }), { kind: "paid", providerReference: "ARIF-1", mode: "test", fee: null });
  assert.deepEqual(interpretArifpayVerification(intent, {
    nonce: "te-test-123", totalAmount: "10.00", currency: "ETB", test: true,
    transaction: { transactionId: "ARIF-NESTED-1", transactionStatus: "SUCCESS" },
  }, { expectedMode: "test" }), { kind: "paid", providerReference: "ARIF-NESTED-1", mode: "test", fee: null });
  assert.deepEqual(interpretArifpayVerification(intent, {
    nonce: "te-test-123", totalAmount: 10, currency: "ETB",
    transactionStatus: "REFUNDED", reference: "ARIF-REFUND-1", test: true,
  }, { expectedMode: "test" }), {
    kind: "refunded", providerReference: "ARIF-REFUND-1", reason: "ArifPay refunded or reversed the payment.",
  });
  assert.throws(() => interpretArifpayVerification(intent, {
    nonce: "te-test-123", totalAmount: 1, currency: "ETB", transactionStatus: "SUCCESS",
  }));
  assert.throws(() => interpretArifpayVerification(intent, {
    sessionId: "session-1", transactionStatus: "SUCCESS", mode: "test",
  }, { expectedMode: "test" }), /did not include the merchant nonce/);
});

test("ArifPay webhook signature is optional unless a dedicated secret is configured", () => {
  const body = JSON.stringify({ nonce: "te-test-123", transactionStatus: "SUCCESS" });
  delete process.env.ARIFPAY_WEBHOOK_SECRET;
  process.env.ARIFPAY_API_KEY = "arif-sandbox-portal-key";
  assert.equal(checkArifpayWebhookSignature(body, new Headers()), true);

  process.env.ARIFPAY_WEBHOOK_SECRET = "webhook-secret";
  const signature = createHmac("sha256", "webhook-secret").update(body).digest("hex");
  assert.equal(checkArifpayWebhookSignature(body, new Headers({ "x-arifpay-signature": signature })), true);
  assert.equal(checkArifpayWebhookSignature(body, new Headers()), false);
});

test("ArifPay returns to provider-appropriate application flows", () => {
  assert.equal(resolveArifpayReturnDestination({
    nonce: "te-onboarding-1", purpose: "SELLER_ONBOARDING", status: "SUCCEEDED",
    returnPath: "/onboarding/local-b2b?step=company",
  }), "/onboarding/local-b2b?step=company&arifpay_nonce=te-onboarding-1");

  assert.equal(resolveArifpayReturnDestination({
    nonce: "te-package-1", purpose: "PACKAGE_PURCHASE", status: "SUCCEEDED",
    returnPath: "/packages?market=LOCAL_B2B",
  }), "/packages?market=LOCAL_B2B&payment=success&payment_provider=arifpay&arifpay_nonce=te-package-1");
});
