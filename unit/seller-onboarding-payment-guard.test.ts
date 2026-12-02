import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../app/generated/prisma/client";
import { OpenPaymentError } from "../lib/new-pkgcontroller/open-payments";
import { assertNoUnusedOnboardingPayment, settleOpenOnboardingPayments } from "../lib/seller-onboarding-payment-guard";

type Row = Record<string, unknown>;

const originalFetch = globalThis.fetch;
const env = { chapa: process.env.CHAPA_SECRET_KEY, stripe: process.env.STRIPE_SECRET_KEY };
test.beforeEach(() => {
  process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
  // No Stripe in these tests: card sessions are treated as absent.
  delete process.env.STRIPE_SECRET_KEY;
});
test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (env.chapa === undefined) delete process.env.CHAPA_SECRET_KEY;
  else process.env.CHAPA_SECRET_KEY = env.chapa;
  if (env.stripe === undefined) delete process.env.STRIPE_SECRET_KEY;
  else process.env.STRIPE_SECRET_KEY = env.stripe;
});

function fakeTx(options: { paid?: Row[]; open?: Row[] } = {}) {
  const calls: unknown[] = [];
  const tx = {
    chapaPaymentIntent: {
      findMany: async ({ where }: { where: Row }) => (where.status === "SUCCEEDED" ? options.paid ?? [] : options.open ?? []),
      updateMany: async (arg: unknown) => { calls.push(arg); return { count: 1 }; },
    },
    newPkgSubscription: { findMany: async () => [] },
  };
  return { tx: tx as unknown as Prisma.TransactionClient, calls };
}

const openIntent = (overrides: Row = {}): Row => ({
  id: "intent-1",
  transactionReference: "te-onboard-0001",
  newPkgPlanIds: ["plan-a"],
  amount: new Prisma.Decimal("1500"),
  checkoutUrl: "https://checkout.chapa.co/onboard",
  createdAt: new Date(Date.now() - 10 * 60_000),
  ...overrides,
});

test("become-a-seller: never pay twice", async (t) => {
  await t.test("a paid but unused onboarding payment blocks a new payment", async () => {
    const { tx } = fakeTx({ paid: [{ id: "paid-1", transactionReference: "te-onboard-paid", amount: new Prisma.Decimal("1500"), currency: "ETB" }] });
    await assert.rejects(
      () => assertNoUnusedOnboardingPayment(tx, "user-1", "seller@example.com"),
      (error: unknown) => error instanceof OpenPaymentError && error.code === "PAYMENT_RECEIVED",
    );
  });

  await t.test("nothing paid yet: a payment may start", async () => {
    const { tx } = fakeTx();
    await assert.doesNotReject(() => assertNoUnusedOnboardingPayment(tx, "user-1", "seller@example.com"));
  });

  await t.test("trying again closes the open Chapa checkout and starts fresh (never reuses a cancelled link)", async () => {
    const { tx } = fakeTx({ open: [openIntent()] });
    globalThis.fetch = async () => Response.json({ status: "success" });
    const result = await settleOpenOnboardingPayments(tx, { userId: "user-1", planIds: ["plan-a"], gateway: "CHAPA", amountEtb: "1500" });
    assert.equal(result.resumeChapa, undefined);
  });

  await t.test("switching to card cancels the open Chapa checkout first", async () => {
    const { tx, calls } = fakeTx({ open: [openIntent()] });
    let cancelled = "";
    globalThis.fetch = async (input) => { cancelled = String(input); return Response.json({ status: "success" }); };
    await settleOpenOnboardingPayments(tx, { userId: "user-1", planIds: ["plan-a"], gateway: "STRIPE" });
    assert.match(cancelled, /\/transaction\/cancel\/te-onboard-0001$/);
    assert.equal((calls[0] as { data: Row }).data.status, "CANCELLED");
  });

  await t.test("refuses while the open Chapa checkout cannot be cancelled", async () => {
    const { tx } = fakeTx({ open: [openIntent({ newPkgPlanIds: ["plan-b"] })] });
    globalThis.fetch = async () => Response.json({ status: "failed" }, { status: 400 });
    await assert.rejects(
      () => settleOpenOnboardingPayments(tx, { userId: "user-1", planIds: ["plan-a"], gateway: "CHAPA", amountEtb: "1500" }),
      (error: unknown) => error instanceof OpenPaymentError && error.code === "PAYMENT_IN_PROGRESS",
    );
  });
});
