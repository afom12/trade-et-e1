import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Prisma } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { processChapaWebhook } from "../lib/payments/chapa";

type Row = Record<string, unknown>;
type Delegate = Record<string, unknown>;

// Refund emails and admin alerts must never leave the test process.
for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "GMAIL", "GENPASSWORD"]) delete process.env[key];

const db = prisma as unknown as Record<string, Delegate> & { $transaction: unknown };
const stubbed: Array<[Delegate, string, unknown]> = [];
const originalTransaction = db.$transaction;
const originalFetch = globalThis.fetch;
const env = { key: process.env.CHAPA_SECRET_KEY, secret: process.env.CHAPA_WEBHOOK_SECRET };

function stub(delegate: Delegate, method: string, fn: unknown) {
  stubbed.push([delegate, method, delegate[method]]);
  delegate[method] = fn;
}

test.afterEach(() => {
  for (const [delegate, method, original] of stubbed.splice(0).reverse()) delegate[method] = original;
  db.$transaction = originalTransaction;
  globalThis.fetch = originalFetch;
  if (env.key === undefined) delete process.env.CHAPA_SECRET_KEY;
  else process.env.CHAPA_SECRET_KEY = env.key;
  if (env.secret === undefined) delete process.env.CHAPA_WEBHOOK_SECRET;
  else process.env.CHAPA_WEBHOOK_SECRET = env.secret;
});

const SECRET = "webhook-secret";
const TX_REF = "te-refund-test-0001";
const sign = (value: string) => createHmac("sha256", SECRET).update(value).digest("hex");

function refundPayload(overrides: Row = {}) {
  return JSON.stringify({
    event: "charge.refunded",
    status: "refunded",
    mode: "test",
    amount: "16125.00",
    currency: "ETB",
    reference: "AP-REF-1",
    tx_ref: TX_REF,
    ...overrides,
  });
}

/** In-memory ledger with one settled payment that activated one package. */
function setup(options: { known?: boolean; chapaStatus?: string } = {}) {
  process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
  process.env.CHAPA_WEBHOOK_SECRET = SECRET;
  const intent: Row = {
    id: "intent-1",
    transactionReference: TX_REF,
    status: "SUCCEEDED",
    purpose: "PACKAGE_PURCHASE",
    userId: "user-1",
    companyId: "company-1",
    amount: new Prisma.Decimal("16125.00"),
    currency: "ETB",
    checkoutUrl: "https://checkout.chapa.co/x",
    providerReference: "AP-REF-1",
    refundReference: null,
  };
  const subscription: Row = { id: "sub-1", userId: "user-1", planName: "Local B2B", status: "ACTIVE" };
  const calls: Record<string, unknown[]> = {};
  const record = (name: string, arg: unknown) => { (calls[name] ??= []).push(arg); };

  stub(db.chapaPaymentIntent, "findUnique", async () => (options.known === false ? null : intent));
  stub(db.chapaPaymentIntent, "findUniqueOrThrow", async () => intent);
  stub(db.chapaPaymentEvent, "upsert", async (arg: unknown) => { record("event.upsert", arg); return { id: "event-1" }; });
  stub(db.chapaPaymentEvent, "update", async (arg: unknown) => { record("event.update", arg); return {}; });
  stub(db.user, "findMany", async () => { record("alert", true); return []; });
  stub(db.user, "findUnique", async () => ({ email: "seller@example.com", name: "Seller" }));

  const tx = {
    $queryRaw: async () => [],
    chapaPaymentIntent: {
      findUnique: async () => ({ id: intent.id }),
      findUniqueOrThrow: async () => intent,
      update: async ({ data }: { data: Row }) => Object.assign(intent, data),
    },
    newPkgSubscription: {
      findMany: async () => (subscription.status === "ACTIVE" ? [subscription] : []),
      update: async ({ data }: { data: Row }) => Object.assign(subscription, data),
    },
    newPkgEvent: { create: async (arg: unknown) => { record("audit", arg); return {}; } },
    userSubscription: { findMany: async () => [] },
    notification: { createMany: async (arg: unknown) => { record("notify", arg); return { count: 1 }; } },
  };
  db.$transaction = async (fn: (client: typeof tx) => unknown) => fn(tx);

  globalThis.fetch = async () => Response.json({
    status: "success",
    data: { amount: "16125.00", currency: "ETB", status: options.chapaStatus ?? "success", tx_ref: TX_REF, mode: "test", reference: "AP-REF-1" },
  });
  return { intent, subscription, calls };
}

test("Chapa webhook processing", async (t) => {
  await t.test("rejects an unsigned delivery", async () => {
    setup();
    const result = await processChapaWebhook(refundPayload(), new Headers({ "x-chapa-signature": "bad" }));
    assert.equal(result.status, 401);
  });

  await t.test("acknowledges unknown references so Chapa stops retrying", async () => {
    const { calls } = setup({ known: false });
    const body = refundPayload({ event: "charge.success", status: "success" });
    const result = await processChapaWebhook(body, new Headers({ "x-chapa-signature": sign(body) }));
    assert.equal(result.status, 200);
    assert.equal(calls["event.upsert"], undefined);
  });

  await t.test("ignores payout events", async () => {
    setup();
    const body = JSON.stringify({ event: "payout.success", type: "Payout", reference: "P-1" });
    const result = await processChapaWebhook(body, new Headers({ "x-chapa-signature": sign(body) }));
    assert.equal(result.status, 200);
    assert.equal(result.body, "Ignored payout event");
  });

  await t.test("a signed refund revokes the package the payment activated", async () => {
    const { intent, subscription, calls } = setup();
    const body = refundPayload();

    const result = await processChapaWebhook(body, new Headers({ "x-chapa-signature": sign(body) }));

    assert.equal(result.status, 200);
    assert.equal(intent.status, "REFUNDED");
    assert.ok(intent.refundedAt instanceof Date);
    assert.equal(subscription.status, "CANCELLED");
    assert.equal((calls.audit?.[0] as { data: Row }).data.eventType, "SUBSCRIPTION_CANCELLED");
    assert.ok(calls.notify, "the seller is told the package was cancelled");
    assert.ok(calls.alert, "admins are alerted");
  });

  await t.test("an unconfirmed refund notice only alerts admins", async () => {
    const { intent, subscription, calls } = setup({ chapaStatus: "success" });
    const body = refundPayload();
    const weak = new Headers({ "chapa-signature": sign(SECRET) });

    const result = await processChapaWebhook(body, weak);

    assert.equal(result.status, 200);
    assert.equal(intent.status, "SUCCEEDED");
    assert.equal(subscription.status, "ACTIVE");
    assert.ok(calls.alert);
  });

  await t.test("a refund confirmed by Chapa's verify is applied even with the static signature", async () => {
    const { intent, subscription } = setup({ chapaStatus: "refunded" });
    const result = await processChapaWebhook(refundPayload(), new Headers({ "chapa-signature": sign(SECRET) }));
    assert.equal(result.status, 200);
    assert.equal(intent.status, "REFUNDED");
    assert.equal(subscription.status, "CANCELLED");
  });
});
