import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/new-pkgcontroller/errors";
import { OpenPaymentError, cancelOpenPayment, closeOpenChapaCheckout, settleOpenPayments } from "../lib/new-pkgcontroller/open-payments";
import { onboardingResumePath } from "../lib/payments/chapa/seller-onboarding";
import { confirmPurchaseAtActivation } from "../lib/new-pkgcontroller/activation";
import { clearExchangeRateCache } from "../lib/exchange-rate";

type Row = Record<string, unknown>;
type Delegate = Record<string, unknown>;

const policy = (prisma as unknown as Record<string, Delegate>).platformCommercialPolicy;
const originalPolicyFind = policy.findUnique;
const originalFetch = globalThis.fetch;
const originalKey = process.env.CHAPA_SECRET_KEY;

test.beforeEach(() => {
  policy.findUnique = async () => null;
  clearExchangeRateCache();
  process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
});
test.afterEach(() => {
  policy.findUnique = originalPolicyFind;
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.CHAPA_SECRET_KEY;
  else process.env.CHAPA_SECRET_KEY = originalKey;
});

const DAY = 86_400_000;
const plan = { id: "plan-local", name: "Local B2B", marketplaces: ["LOCAL_B2B"] };

/** Minimal transaction fake: open Chapa intents, pending rows and held packages. */
function fakeTx(options: { intents?: Row[]; pending?: Row[]; held?: Row[] } = {}) {
  const calls: Record<string, unknown[]> = {};
  const record = (name: string, arg: unknown) => { (calls[name] ??= []).push(arg); };
  const tx = {
    chapaPaymentIntent: {
      findMany: async () => options.intents ?? [],
      updateMany: async (arg: unknown) => { record("intent.updateMany", arg); return { count: 1 }; },
    },
    newPkgSubscription: {
      findMany: async ({ where }: { where: Row }) => (where.status === "ACTIVE" ? options.held ?? [] : options.pending ?? []),
    },
    newPkgPlan: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.map(id => ({ id, name: id === plan.id ? plan.name : "Other package", marketplaces: ["LOCAL_B2B"] })),
    },
  };
  return { tx: tx as unknown as Prisma.TransactionClient, calls };
}

function openChapa(overrides: Row = {}): Row {
  return {
    id: "intent-1",
    transactionReference: "te-open-0001",
    newPkgPlanIds: [plan.id],
    amount: new Prisma.Decimal("3000"),
    currency: "ETB",
    checkoutUrl: "https://checkout.chapa.co/open",
    createdAt: new Date(Date.now() - 10 * 60_000),
    ...overrides,
  };
}

const guard = { companyId: "company-1", marketplaces: ["LOCAL_B2B"], actorId: "user-1" };

test("one open payment per marketplace", async (t) => {
  await t.test("never reuses an open Chapa link, even the identical one: a cancelled link shows 'cancelled by the user'", async () => {
    const { tx, calls } = fakeTx({ intents: [openChapa({ createdAt: new Date(Date.now() - 60_000) })] });
    // The payer cancelled on Chapa's page: Chapa refuses to cancel again and still verifies it as pending.
    globalThis.fetch = async (input) => String(input).includes("/transaction/cancel/")
      ? Response.json({ status: "failed", message: "Transaction cannot be cancelled" }, { status: 400 })
      : Response.json({ status: "success", data: { amount: "3000", currency: "ETB", status: "pending", tx_ref: "te-open-0001" } });
    const result = await settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "CHAPA", amount: "3000" });
    assert.equal(result.resumeChapa, undefined);
    assert.equal((calls["intent.updateMany"]?.[0] as { data: Row }).data.status, "CANCELLED");
  });

  await t.test("never closes an identical open checkout Chapa reports as paid: no second payment", async () => {
    const { tx, calls } = fakeTx({ intents: [openChapa({ createdAt: new Date(Date.now() - 60_000) })] });
    globalThis.fetch = async (input) => String(input).includes("/transaction/cancel/")
      ? Response.json({ status: "failed" }, { status: 400 })
      : Response.json({ status: "success", data: { amount: "3000", currency: "ETB", status: "success", tx_ref: "te-open-0001" } });
    await assert.rejects(
      () => settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "CHAPA", amount: "3000" }),
      (error: unknown) => error instanceof OpenPaymentError && error.code === "PAYMENT_IN_PROGRESS",
    );
    assert.equal(calls["intent.updateMany"], undefined);
  });

  await t.test("cancels a different open Chapa checkout at Chapa before a new payment", async () => {
    const { tx, calls } = fakeTx({ intents: [openChapa({ newPkgPlanIds: ["plan-other"] })] });
    let cancelled = "";
    globalThis.fetch = async (input) => { cancelled = String(input); return Response.json({ status: "success" }); };
    await settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "STRIPE" });
    assert.match(cancelled, /\/transaction\/cancel\/te-open-0001$/);
    assert.equal((calls["intent.updateMany"]?.[0] as { data: Row }).data.status, "CANCELLED");
  });

  await t.test("refuses while Chapa cannot confirm a checkout is unpaid", async () => {
    const { tx } = fakeTx({ intents: [openChapa({ newPkgPlanIds: ["plan-other"], createdAt: new Date(Date.now() - 2 * 60_000) })] });
    // Cancel refused and verify unreachable: it may be paid, so it stays open.
    globalThis.fetch = async () => Response.json({ status: "failed" }, { status: 400 });
    await assert.rejects(
      () => settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "STRIPE" }),
      (error: unknown) => error instanceof OpenPaymentError && error.code === "PAYMENT_IN_PROGRESS",
    );
  });

  await t.test("closes an older unpaid checkout Chapa refuses to cancel, keeping it re-checkable", async () => {
    const { tx, calls } = fakeTx({ intents: [openChapa({ newPkgPlanIds: ["plan-other"], createdAt: new Date(Date.now() - 3 * 3_600_000) })] });
    // Cancel refused (the payer cancelled on Chapa's page); verify still says pending.
    globalThis.fetch = async (input) => String(input).includes("/transaction/cancel/")
      ? Response.json({ status: "failed", message: "Transaction cannot be cancelled" }, { status: 400 })
      : Response.json({ status: "success", data: { amount: "3000", currency: "ETB", status: "pending", tx_ref: "te-open-0001" } });
    await settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "STRIPE" });
    const [update] = calls["intent.updateMany"] as Array<{ data: Row }>;
    assert.equal(update.data.status, "CANCELLED");
    assert.equal(update.data.providerCancelledAt, null, "stays in the late-payment re-check window");
  });

  await t.test("never closes an older checkout Chapa reports as paid", async () => {
    const { tx, calls } = fakeTx({ intents: [openChapa({ newPkgPlanIds: ["plan-other"], createdAt: new Date(Date.now() - 3 * 3_600_000) })] });
    globalThis.fetch = async (input) => String(input).includes("/transaction/cancel/")
      ? Response.json({ status: "failed" }, { status: 400 })
      : Response.json({ status: "success", data: { amount: "3000", currency: "ETB", status: "success", tx_ref: "te-open-0001" } });
    await assert.rejects(
      () => settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "STRIPE" }),
      (error: unknown) => error instanceof OpenPaymentError && error.code === "PAYMENT_IN_PROGRESS",
    );
    assert.equal(calls["intent.updateMany"], undefined);
  });

  await t.test("replaces an identical older checkout with a fresh one", async () => {
    const { tx, calls } = fakeTx({ intents: [openChapa({ createdAt: new Date(Date.now() - 3 * 3_600_000) })] });
    globalThis.fetch = async () => Response.json({ status: "success" });
    const result = await settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "CHAPA", amount: "3000" });
    assert.equal(result.resumeChapa, undefined);
    assert.equal((calls["intent.updateMany"]?.[0] as { data: Row }).data.status, "CANCELLED");
  });

  await t.test("never closes a pending bank transfer automatically", async () => {
    const { tx } = fakeTx({
      pending: [{
        id: "manual-1", planId: "plan-other", planName: "Global", marketplaces: ["LOCAL_B2B"], price: new Prisma.Decimal("5000"),
        currency: "ETB", paymentMethod: "MANUAL", status: "PENDING", createdAt: new Date(),
      }],
    });
    await assert.rejects(
      () => settleOpenPayments(tx, { ...guard, planIds: [plan.id], gateway: "CHAPA" }),
      (error: unknown) => error instanceof OpenPaymentError && error.code === "BANK_TRANSFER_PENDING",
    );
  });
});

/** Transaction fake for a buyer cancel: one Chapa intent and/or one pending card row. */
function cancelTx(options: { intent?: Row | null; cardRow?: Row | null } = {}) {
  const calls: Record<string, unknown[]> = {};
  const record = (name: string, arg: unknown) => { (calls[name] ??= []).push(arg); };
  const tx = {
    chapaPaymentIntent: {
      findFirst: async () => options.intent ?? null,
      update: async (arg: unknown) => { record("intent.update", arg); return {}; },
      updateMany: async (arg: unknown) => { record("intent.updateMany", arg); return { count: 1 }; },
    },
    newPkgSubscription: {
      findFirst: async () => options.cardRow ?? null,
      findMany: async () => (options.cardRow ? [options.cardRow] : []),
      update: async (arg: unknown) => { record("subscription.update", arg); return {}; },
    },
    newPkgEvent: { create: async () => ({ id: "event-1" }) },
  };
  return { tx: tx as unknown as Prisma.TransactionClient, calls };
}

test("buyer cancels an open payment", async (t) => {
  const cancel = { companyId: "company-1", actorId: "user-1" };

  await t.test("a Chapa payment already closed by the re-check counts as cancelled", async () => {
    const { tx, calls } = cancelTx({ intent: openChapa({ status: "FAILED" }) });
    let chapaCalled = false;
    globalThis.fetch = async () => { chapaCalled = true; return Response.json({ status: "success" }); };

    await cancelOpenPayment(tx, { ...cancel, gateway: "CHAPA", id: "intent-1" });

    assert.equal(chapaCalled, false);
    assert.equal(calls["intent.update"], undefined);
  });

  await t.test("a checkout the payer already cancelled on Chapa's page cancels at once, even if just opened", async () => {
    const { tx, calls } = cancelTx({ intent: openChapa({ status: "PENDING", createdAt: new Date(Date.now() - 60_000) }) });
    // Chapa refuses to cancel it again and still verifies it as pending.
    globalThis.fetch = async (input) => String(input).includes("/transaction/cancel/")
      ? Response.json({ status: "failed", message: "Transaction cannot be cancelled" }, { status: 400 })
      : Response.json({ status: "success", data: { amount: "3000", currency: "ETB", status: "pending", tx_ref: "te-open-0001" } });

    await cancelOpenPayment(tx, { ...cancel, gateway: "CHAPA", id: "intent-1" });

    assert.equal((calls["intent.updateMany"]?.[0] as { data: Row }).data.status, "CANCELLED");
  });

  await t.test("a Chapa payment already received is never cancelled", async () => {
    const { tx } = cancelTx({ intent: openChapa({ status: "SUCCEEDED" }) });
    await assert.rejects(
      () => cancelOpenPayment(tx, { ...cancel, gateway: "CHAPA", id: "intent-1" }),
      (error: unknown) => error instanceof OpenPaymentError && error.code === "PAYMENT_RECEIVED",
    );
  });

  await t.test("a card checkout whose Stripe session was never created can be cancelled", async () => {
    const { tx, calls } = cancelTx({
      cardRow: { id: "sub-card", status: "PENDING", paymentMethod: "STRIPE", paymentReference: null, checkoutSessionId: null },
    });

    await cancelOpenPayment(tx, { ...cancel, gateway: "STRIPE", id: "pending:sub-card" });

    const [update] = calls["subscription.update"] as Array<{ where: Row; data: Row }>;
    assert.equal(update.where.id, "sub-card");
    assert.equal(update.data.status, "REJECTED");
  });
});

function pendingRow(overrides: Row = {}) {
  return {
    id: "sub-new",
    companyId: "company-1",
    status: "PENDING",
    planId: "plan-local",
    planName: "Local B2B (Monthly)",
    marketplaces: ["LOCAL_B2B"],
    services: ["POST"],
    maxListings: 100,
    termMonths: 1,
    termDays: 0,
    price: new Prisma.Decimal("3000"),
    currency: "ETB",
    purchaseKind: "NEW",
    replacesSubscriptionIds: [],
    scheduledStartAt: null,
    ...overrides,
  };
}

function heldLocal(overrides: Row = {}) {
  const now = Date.now();
  return {
    id: "held-1", planId: "plan-local", planName: "Local B2B (Monthly)", marketplaces: ["LOCAL_B2B"], services: ["POST"],
    maxListings: 100, termMonths: 1, termDays: 0, price: new Prisma.Decimal("3000"), currency: "ETB",
    paidAmount: new Prisma.Decimal("3000"), startDate: new Date(now - 5 * DAY), endDate: new Date(now + 25 * DAY),
    ...overrides,
  };
}

test("activation refuses duplicate payments", async (t) => {
  await t.test("a second payment for a package the company already holds is refused", async () => {
    const { tx } = fakeTx({ held: [heldLocal()] });
    await assert.rejects(
      () => confirmPurchaseAtActivation(tx, pendingRow(), new Date()),
      (error: unknown) => error instanceof HttpError && error.status === 409 && /duplicate/i.test(error.message),
    );
  });

  await t.test("two new purchases racing across gateways: the second is refused", async () => {
    // The first payment activated after this one was priced as NEW.
    const { tx } = fakeTx({ held: [heldLocal({ id: "first-payment" })] });
    await assert.rejects(() => confirmPurchaseAtActivation(tx, pendingRow({ purchaseKind: "NEW" }), new Date()), HttpError);
  });

  await t.test("a paid upgrade is accepted and replaces exactly what it priced", async () => {
    const { tx } = fakeTx({ held: [heldLocal()] });
    const upgrade = pendingRow({
      planId: "plan-all", planName: "All Access", marketplaces: ["LOCAL_B2B", "GLOBAL_MARKET"], maxListings: 500,
      price: new Prisma.Decimal("11000"), purchaseKind: "UPGRADE", replacesSubscriptionIds: ["held-1"],
    });
    const quote = await confirmPurchaseAtActivation(tx, upgrade, new Date());
    assert.equal(quote.kind, "UPGRADE");
    assert.deepEqual(quote.replaces.map(r => r.id), ["held-1"]);
  });

  await t.test("an upgrade is refused if another package was activated after it was priced", async () => {
    const { tx } = fakeTx({ held: [heldLocal(), heldLocal({ id: "held-2", planName: "Local B2B (bought later)" })] });
    const upgrade = pendingRow({
      planId: "plan-all", planName: "All Access", marketplaces: ["LOCAL_B2B", "GLOBAL_MARKET"], maxListings: 500,
      price: new Prisma.Decimal("11000"), purchaseKind: "UPGRADE", replacesSubscriptionIds: ["held-1"],
    });
    await assert.rejects(() => confirmPurchaseAtActivation(tx, upgrade, new Date()), HttpError);
  });

  await t.test("a renewal paid in the last 14 days starts when the current term ends", async () => {
    const end = new Date(Date.now() + 3 * DAY);
    const { tx } = fakeTx({ held: [heldLocal({ startDate: new Date(Date.now() - 27 * DAY), endDate: end })] });
    const quote = await confirmPurchaseAtActivation(tx, pendingRow({ purchaseKind: "RENEWAL" }), new Date());
    assert.equal(quote.kind, "RENEWAL");
    assert.equal(quote.startsAt, end.toISOString());
  });
});

test("payer back from Chapa's page", async (t) => {
  const recent = { id: "intent-1", reference: "te-open-0001", createdAt: new Date(Date.now() - 2 * 60_000) };
  const refusedCancel = (verifyStatus: string) => async (input: string | URL | Request) =>
    String(input).includes("/transaction/cancel/")
      ? Response.json({ status: "failed", message: "Transaction cannot be cancelled" }, { status: 400 })
      : Response.json({ status: "success", data: { amount: "3000", currency: "ETB", status: verifyStatus, tx_ref: "te-open-0001" } });

  await t.test("closes a checkout they just cancelled, so the retry opens a fresh one", async () => {
    const { tx, calls } = fakeTx();
    globalThis.fetch = refusedCancel("pending");
    assert.equal(await closeOpenChapaCheckout(tx, recent, "The payer left Chapa without paying.", new Date(), { payerLeft: true }), true);
    const [update] = calls["intent.updateMany"] as Array<{ data: Row }>;
    assert.equal(update.data.status, "CANCELLED");
    assert.equal(update.data.providerCancelledAt, null, "a late payment still settles");
  });

  await t.test("never closes a checkout Chapa reports as paid", async () => {
    const { tx, calls } = fakeTx();
    globalThis.fetch = refusedCancel("success");
    assert.equal(await closeOpenChapaCheckout(tx, recent, "The payer left Chapa without paying.", new Date(), { payerLeft: true }), false);
    assert.equal(calls["intent.updateMany"], undefined);
  });

  await t.test("without payerLeft a recent checkout stays open (it may be mid-payment)", async () => {
    const { tx } = fakeTx();
    globalThis.fetch = refusedCancel("pending");
    assert.equal(await closeOpenChapaCheckout(tx, recent, "Replaced by a new checkout."), false);
  });
});

test("paid onboarding resumes business details on the chosen market", () => {
  assert.equal(
    onboardingResumePath("/onboarding/international-b2b?market=africa", "te-onboard-1"),
    "/onboarding/international-b2b?market=africa&chapa_tx_ref=te-onboard-1",
  );
  assert.equal(onboardingResumePath("/onboarding/local-b2b", "te-onboard-2"), "/onboarding/local-b2b?chapa_tx_ref=te-onboard-2");
});
