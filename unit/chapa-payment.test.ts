import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  assertChapaKeyAllowed,
  assertChapaPaymentMatches,
  cancelChapaTransaction,
  ChapaAmountLimitError,
  ChapaConfigurationError,
  chapaCustomerEmail,
  ChapaEmailError,
  chapaKeyMode,
  chapaLiveModeRequired,
  checkChapaWebhookSignature,
  expectedChapaMode,
  refundChapaTransaction,
  ChapaApiError,
  ChapaPaymentMismatchError,
  initializeChapaTransaction,
  interpretChapaVerification,
  toChapaCustomizationText,
  verifyChapaTransaction,
  verifyChapaWebhookSignature,
} from "../lib/payments/chapa";
import { assertWithinChapaLimit } from "../lib/payments/chapa/package-checkout";

const originalFetch = globalThis.fetch;
const originalSecret = process.env.CHAPA_SECRET_KEY;
const originalApiUrl = process.env.CHAPA_API_URL;
const originalWebhookSecret = process.env.CHAPA_WEBHOOK_SECRET;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalSecret === undefined) delete process.env.CHAPA_SECRET_KEY;
  else process.env.CHAPA_SECRET_KEY = originalSecret;
  if (originalApiUrl === undefined) delete process.env.CHAPA_API_URL;
  else process.env.CHAPA_API_URL = originalApiUrl;
  if (originalWebhookSecret === undefined) delete process.env.CHAPA_WEBHOOK_SECRET;
  else process.env.CHAPA_WEBHOOK_SECRET = originalWebhookSecret;
});

test("Chapa payment client", async (t) => {
  await t.test("initializes a hosted ETB checkout with server-owned URLs", async () => {
    process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
    process.env.CHAPA_API_URL = "https://chapa.test/v1/";
    let request: { url?: string; init?: RequestInit; body?: Record<string, unknown> } = {};
    globalThis.fetch = async (input, init) => {
      request = {
        url: String(input),
        init,
        body: JSON.parse(String(init?.body)),
      };
      return Response.json({
        status: "success",
        data: { checkout_url: "https://checkout.chapa.co/example" },
      });
    };

    const result = await initializeChapaTransaction({
      amount: 125,
      currency: "ETB",
      email: "buyer@example.com",
      firstName: "Abebe",
      lastName: "Kebede",
      phoneNumber: "0912345678",
      title: "TradeEthiopia",
      description: "Test purchase",
      returnPath: "/account",
      transactionReference: "te-test-123",
      callbackUrl: "https://trade.example/api/payments/chapa/webhook",
      returnUrl: "https://trade.example/account?tx_ref=te-test-123",
    });

    assert.equal(request.url, "https://chapa.test/v1/transaction/initialize");
    assert.equal(
      (request.init?.headers as Record<string, string>).Authorization,
      "Bearer CHASECK_TEST-example",
    );
    assert.equal(request.body?.amount, "125.00");
    assert.equal(request.body?.tx_ref, "te-test-123");
    assert.equal(result.checkoutUrl, "https://checkout.chapa.co/example");
  });

  await t.test("verifies a transaction through Chapa", async () => {
    process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
    globalThis.fetch = async () =>
      Response.json({
        status: "success",
        data: {
          amount: 125,
          currency: "ETB",
          status: "success",
          tx_ref: "te-test-123",
          reference: null,
        },
      });
    const result = await verifyChapaTransaction("te-test-123");
    assert.equal(result.data?.status, "success");
    assert.equal(result.data?.tx_ref, "te-test-123");
  });

  await t.test("rejects failed initialization responses", async () => {
    process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
    globalThis.fetch = async () =>
      Response.json({ status: "failed", message: "Invalid request", data: null }, { status: 400 });
    await assert.rejects(
      () =>
        initializeChapaTransaction({
          amount: 10,
          currency: "ETB",
          email: "buyer@example.com",
          firstName: "Abebe",
          lastName: "Kebede",
          title: "Payment",
          description: "Test",
          returnPath: "/",
          transactionReference: "te-test-456",
          callbackUrl: "https://trade.example/callback",
          returnUrl: "https://trade.example/return",
        }),
      ChapaApiError,
    );
  });

  await t.test("sends only customization text that Chapa accepts", async () => {
    process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
    let body: { customization?: { title?: string; description?: string } } = {};
    globalThis.fetch = async (_input, init) => {
      body = JSON.parse(String(init?.body));
      return Response.json({ status: "success", data: { checkout_url: "https://checkout.chapa.co/x" } });
    };

    await initializeChapaTransaction({
      amount: 10,
      currency: "ETB",
      email: "buyer@example.com",
      firstName: "Abebe",
      lastName: "Kebede",
      title: "More than sixteen characters",
      description: "Local Shop (B2C) & more",
      returnPath: "/",
      transactionReference: "te-test-title-limit",
      callbackUrl: "https://trade.example/callback",
      returnUrl: "https://trade.example/return",
    });

    assert.equal(body.customization?.title, "More than sixtee");
    assert.equal(body.customization?.description, "Local Shop B2C more");
  });

  await t.test("checks both documented webhook signature forms", () => {
    process.env.CHAPA_WEBHOOK_SECRET = "webhook-secret";
    const rawBody = JSON.stringify({ event: "charge.success", tx_ref: "te-test-123" });
    const payloadSignature = createHmac("sha256", "webhook-secret")
      .update(rawBody)
      .digest("hex");
    const secretSignature = createHmac("sha256", "webhook-secret")
      .update("webhook-secret")
      .digest("hex");

    assert.equal(
      verifyChapaWebhookSignature(rawBody, new Headers({ "x-chapa-signature": payloadSignature })),
      true,
    );
    assert.equal(
      verifyChapaWebhookSignature(rawBody, new Headers({ "chapa-signature": secretSignature })),
      true,
    );
    assert.equal(
      verifyChapaWebhookSignature(rawBody, new Headers({ "x-chapa-signature": "invalid" })),
      false,
    );
  });

  await t.test("rejects verified payment identity, currency, or amount mismatches", () => {
    const valid = {
      expectedReference: "te-test-123",
      expectedAmount: "125.00",
      expectedCurrency: "ETB",
      actualReference: "te-test-123",
      actualAmount: 125,
      actualCurrency: "ETB",
    };
    assert.doesNotThrow(() => assertChapaPaymentMatches(valid));
    assert.throws(() => assertChapaPaymentMatches({ ...valid, actualReference: "te-other" }));
    assert.throws(() => assertChapaPaymentMatches({ ...valid, actualAmount: 1 }));
    assert.throws(() => assertChapaPaymentMatches({ ...valid, actualCurrency: "USD" }));
  });
});

test("Chapa customization text", () => {
  assert.equal(toChapaCustomizationText("Local Shop (B2C)", 500, "x"), "Local Shop B2C");
  assert.equal(toChapaCustomizationText("All-Access_v2.0", 500, "x"), "All-Access_v2.0");
  assert.equal(toChapaCustomizationText("Seller   packages ", 500, "x"), "Seller packages");
  assert.equal(toChapaCustomizationText("TradeEthiopia Premium", 16, "x"), "TradeEthiopia Pr");
  assert.equal(toChapaCustomizationText("€€€", 16, "TradeEthiopia"), "TradeEthiopia");
});

test("Chapa verification outcome", async (t) => {
  const intent = { transactionReference: "te-test-123", amount: "125.00", currency: "ETB" };
  const response = (status: string, overrides: Record<string, unknown> = {}) => ({
    status: "success",
    data: { amount: "125.00", currency: "ETB", status, tx_ref: "te-test-123", reference: "REF-1", ...overrides },
  });

  await t.test("maps Chapa statuses to internal outcomes", () => {
    assert.deepEqual(
      interpretChapaVerification(intent, response("success", { mode: "test", charge: "3.5" })),
      { kind: "paid", providerReference: "REF-1", mode: "test", fee: "3.50" },
    );
    assert.equal(interpretChapaVerification(intent, response("pending")).kind, "pending");
    assert.equal(interpretChapaVerification(intent, response("failed")).kind, "failed");
    assert.equal(interpretChapaVerification(intent, response("cancelled")).kind, "cancelled");
  });

  await t.test("falls back to the transaction reference when Chapa has no provider reference", () => {
    assert.deepEqual(
      interpretChapaVerification(intent, response("success", { reference: null })),
      { kind: "paid", providerReference: "te-test-123", mode: null, fee: null },
    );
  });

  await t.test("treats an unsuccessful API envelope as still pending", () => {
    assert.equal(interpretChapaVerification(intent, { ...response("success"), status: "failed" }).kind, "pending");
    assert.equal(interpretChapaVerification(intent, { status: "success", data: null }).kind, "pending");
  });

  await t.test("maps refunds and reversals so access can be revoked", () => {
    assert.equal(interpretChapaVerification(intent, response("refunded")).kind, "refunded");
    assert.equal(interpretChapaVerification(intent, response("reversed")).kind, "refunded");
  });

  await t.test("never accepts a test-mode payment where live payments are required", () => {
    assert.throws(
      () => interpretChapaVerification(intent, response("success", { mode: "test" }), { expectedMode: "live" }),
      ChapaPaymentMismatchError,
    );
    assert.throws(
      () => interpretChapaVerification(intent, response("success"), { expectedMode: "live" }),
      ChapaPaymentMismatchError,
      "a live-only environment needs Chapa to say live explicitly",
    );
    assert.equal(
      interpretChapaVerification(intent, response("success", { mode: "live" }), { expectedMode: "live" }).kind,
      "paid",
    );
    assert.throws(
      () => interpretChapaVerification(intent, response("success", { mode: "live" }), { expectedMode: "test" }),
      ChapaPaymentMismatchError,
    );
  });

  await t.test("rejects a successful payment for the wrong amount", () => {
    assert.throws(
      () => interpretChapaVerification(intent, response("success", { amount: "1.00" })),
      ChapaPaymentMismatchError,
    );
  });
});

test("Chapa live-mode guard", async (t) => {
  await t.test("detects test keys and requires live payments on Vercel production", () => {
    assert.equal(chapaKeyMode("CHASECK_TEST-abc"), "test");
    assert.equal(chapaKeyMode("CHASECK-abc"), "live");
    assert.equal(chapaLiveModeRequired({ VERCEL_ENV: "production" }), true);
    assert.equal(chapaLiveModeRequired({ VERCEL_ENV: "preview" }), false);
    assert.equal(chapaLiveModeRequired({ CHAPA_REQUIRE_LIVE: "true" }), true);
    assert.equal(chapaLiveModeRequired({ VERCEL_ENV: "production", CHAPA_REQUIRE_LIVE: "false" }), false);
  });

  await t.test("refuses to use a test key where live payments are required", () => {
    assert.throws(() => assertChapaKeyAllowed("CHASECK_TEST-abc", { VERCEL_ENV: "production" }), ChapaConfigurationError);
    assert.doesNotThrow(() => assertChapaKeyAllowed("CHASECK-abc", { VERCEL_ENV: "production" }));
    assert.doesNotThrow(() => assertChapaKeyAllowed("CHASECK_TEST-abc", {}));
    assert.equal(expectedChapaMode("CHASECK-abc", {}), "live");
    assert.equal(expectedChapaMode("CHASECK_TEST-abc", { CHAPA_REQUIRE_LIVE: "true" }), "live");
  });
});

test("Chapa limits", async (t) => {
  await t.test("allows 9,999,999.99 ETB and rejects 10,000,000.00", () => {
    assert.doesNotThrow(() => assertWithinChapaLimit(9_999_999.99));
    assert.throws(() => assertWithinChapaLimit(10_000_000), ChapaAmountLimitError);
  });

  await t.test("sends Chapa an email it accepts, falling back to the company email", () => {
    const long = `${"a".repeat(45)}@example.com`;
    assert.equal(chapaCustomerEmail(["buyer@example.com"]), "buyer@example.com");
    assert.equal(chapaCustomerEmail([long, "finance@company.et"]), "finance@company.et");
    assert.throws(() => chapaCustomerEmail([long, null]), ChapaEmailError);
  });
});

test("Chapa webhook signatures", async (t) => {
  const secret = "webhook-secret";
  const body = { event: "charge.success", tx_ref: "te-test-123" };
  const pretty = JSON.stringify(body, null, 2);
  const sign = (value: string) => createHmac("sha256", secret).update(value).digest("hex");

  await t.test("trusts the payload only with a matching x-chapa-signature", () => {
    process.env.CHAPA_WEBHOOK_SECRET = secret;
    assert.equal(checkChapaWebhookSignature(pretty, new Headers({ "x-chapa-signature": sign(pretty) })), "payload");
    // Chapa signs JSON.stringify(body); a differently formatted raw body still verifies.
    assert.equal(checkChapaWebhookSignature(pretty, new Headers({ "x-chapa-signature": sign(JSON.stringify(body)) })), "payload");
    assert.equal(checkChapaWebhookSignature(pretty, new Headers({ "chapa-signature": sign(secret) })), "secret");
  });

  await t.test("rejects an altered body even when the static header is valid", () => {
    process.env.CHAPA_WEBHOOK_SECRET = secret;
    const headers = new Headers({ "x-chapa-signature": sign(pretty), "chapa-signature": sign(secret) });
    assert.equal(checkChapaWebhookSignature(pretty.replace("te-test-123", "te-forged-999"), headers), null);
  });
});

test("Chapa cancel and refund calls", async (t) => {
  await t.test("cancels an unpaid checkout with PUT", async () => {
    process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
    process.env.CHAPA_API_URL = "https://chapa.test/v1";
    let seen: { url: string; method?: string } | null = null;
    globalThis.fetch = async (input, init) => {
      seen = { url: String(input), method: init?.method };
      return Response.json({ status: "success", message: "Transaction cancelled" });
    };
    assert.equal(await cancelChapaTransaction("te-test-123"), true);
    assert.deepEqual(seen, { url: "https://chapa.test/v1/transaction/cancel/te-test-123", method: "PUT" });

    globalThis.fetch = async () => Response.json({ status: "failed", message: "Transaction is not active" }, { status: 400 });
    assert.equal(await cancelChapaTransaction("te-test-123"), false);
  });

  await t.test("starts a refund and returns Chapa's refund reference", async () => {
    process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
    process.env.CHAPA_API_URL = "https://chapa.test/v1";
    let sent: Record<string, unknown> = {};
    globalThis.fetch = async (input, init) => {
      assert.equal(String(input), "https://chapa.test/v1/refund/te-test-123");
      sent = JSON.parse(String(init?.body));
      return Response.json({ status: "success", data: { ref_id: "MERC-REF-1" } });
    };
    const result = await refundChapaTransaction("te-test-123", { amount: "50.00", reason: "Duplicate", reference: "rf-1" });
    assert.deepEqual(result, { refundReference: "MERC-REF-1" });
    assert.deepEqual(sent, { amount: "50.00", reason: "Duplicate", reference: "rf-1" });
  });
});
