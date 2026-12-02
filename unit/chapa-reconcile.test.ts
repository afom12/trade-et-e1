import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { reconcileChapaPackagePayment, sweepChapaPayments } from "../lib/payments/chapa";

type Row = Record<string, unknown>;
type StatusFilter = string | { not?: string; in?: string[]; notIn?: string[] } | undefined;

const originalFetch = globalThis.fetch;
const originalSecret = process.env.CHAPA_SECRET_KEY;
const db = prisma as unknown as Record<string, Record<string, unknown>> & { $transaction: unknown };
const intentDelegate = db.chapaPaymentIntent;
// Admin alerts and reminder emails must never leave the test process.
for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "GMAIL", "GENPASSWORD"]) delete process.env[key];
const sideEffects = {
  userFindMany: db.user.findMany,
  notificationCreateMany: db.notification.createMany,
};
db.user.findMany = async () => [];
db.notification.createMany = async () => ({ count: 0 });
test.after(() => {
  db.user.findMany = sideEffects.userFindMany;
  db.notification.createMany = sideEffects.notificationCreateMany;
});
const originals = {
  findUnique: intentDelegate.findUnique,
  findUniqueOrThrow: intentDelegate.findUniqueOrThrow,
  findMany: intentDelegate.findMany,
  updateMany: intentDelegate.updateMany,
  transaction: db.$transaction,
};

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalSecret === undefined) delete process.env.CHAPA_SECRET_KEY;
  else process.env.CHAPA_SECRET_KEY = originalSecret;
  intentDelegate.findUnique = originals.findUnique;
  intentDelegate.findUniqueOrThrow = originals.findUniqueOrThrow;
  intentDelegate.findMany = originals.findMany;
  intentDelegate.updateMany = originals.updateMany;
  db.$transaction = originals.transaction;
});

const TX_REF = "te-reconcile-test-0001";
const HOUR = 60 * 60_000;

function intentRow(overrides: Row = {}): Row {
  return {
    id: "intent-1",
    transactionReference: TX_REF,
    status: "PENDING",
    purpose: "PACKAGE_PURCHASE",
    userId: "user-1",
    companyId: "company-1",
    packageId: null,
    newPkgPlanIds: ["plan-usd"],
    amount: new Prisma.Decimal("16125.00"),
    currency: "ETB",
    checkoutUrl: "https://checkout.chapa.co/example",
    providerReference: null,
    paidAt: null,
    createdAt: new Date(Date.now() - HOUR),
    ...overrides,
  };
}

/** Stubs Chapa's verify endpoint. `byRef` maps tx_ref to a status, or to an Error to simulate an outage. */
function chapaReports(byRef: Record<string, string | Error> | string, amount = "16125.00") {
  process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
  const verified: string[] = [];
  globalThis.fetch = async (input) => {
    const txRef = decodeURIComponent(String(input).split("/").pop() ?? "");
    verified.push(txRef);
    const status = typeof byRef === "string" ? byRef : byRef[txRef];
    if (status instanceof Error) throw status;
    return Response.json({
      status: "success",
      data: { amount, currency: "ETB", status, tx_ref: txRef, reference: `CHAPA-${txRef}` },
    });
  };
  return { verified };
}

/** Stubs Chapa's verify endpoint refusing the reference with an HTTP error. */
function chapaRefuses(status: number, message: string) {
  process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
  globalThis.fetch = async () => Response.json({ message, status: "failed", data: null }, { status });
}

function statusMatches(status: string, filter: StatusFilter) {
  if (filter === undefined) return true;
  if (typeof filter === "string") return status === filter;
  if (filter.not !== undefined && status === filter.not) return false;
  if (filter.in && !filter.in.includes(status)) return false;
  if (filter.notIn && filter.notIn.includes(status)) return false;
  return true;
}

/**
 * In-memory stand-in for the Prisma calls reconciliation makes. Status guards
 * on updateMany are enforced, so tests observe real outcomes, not query shapes.
 */
function fakeDatabase(intents: Row[], txOverrides: Record<string, Record<string, unknown>> = {}) {
  const rows = new Map(intents.map(row => [row.id as string, { ...row }]));
  const byRef = (ref: unknown) => [...rows.values()].find(row => row.transactionReference === ref);
  const calls: Record<string, unknown[]> = {};
  const record = (name: string, arg: unknown) => { (calls[name] ??= []).push(arg); };

  intentDelegate.findUnique = async ({ where }: { where: Row }) => byRef(where.transactionReference) ?? null;
  intentDelegate.findUniqueOrThrow = async ({ where }: { where: Row }) => rows.get(where.id as string);
  intentDelegate.findMany = async ({ where }: { where: Row }) => [...rows.values()].filter(row =>
    where.purpose === undefined || (
      row.purpose === where.purpose &&
      statusMatches(row.status as string, where.status as StatusFilter) &&
      !row.claimedAt &&
      !(where.claimReminderSentAt === null && row.claimReminderSentAt)
    ));
  intentDelegate.updateMany = async ({ where, data }: { where: Row; data: Row }) => {
    record("intent.updateMany", { where, data });
    const row = where.id ? rows.get(where.id as string) : undefined;
    if (!row || !statusMatches(row.status as string, where.status as StatusFilter)) return { count: 0 };
    Object.assign(row, data);
    return { count: 1 };
  };

  const tx = {
    $queryRaw: async () => [],
    chapaPaymentIntent: {
      findUniqueOrThrow: async ({ where }: { where: Row }) => rows.get(where.id as string),
      update: async ({ where, data }: { where: Row; data: Row }) => Object.assign(rows.get(where.id as string)!, data),
    },
    newPkgPlan: {
      findUnique: async () => ({
        id: "plan-usd",
        name: "All Access",
        marketplaces: ["LOCAL_B2B"],
        price: new Prisma.Decimal("129.00"),
        currency: "USD",
        termMonths: 1,
        termDays: 0,
        maxListings: 500,
        services: [],
      }),
    },
    newPkgSubscription: {
      findFirst: async (arg: unknown) => {
        record("subscription.findFirst", arg);
        return null;
      },
      findMany: async () => [],
      create: async (arg: { data: Row }) => {
        record("subscription.create", arg);
        return { id: "sub-new", status: "PENDING", companyId: "company-1", ...arg.data };
      },
      update: async (arg: { data: Row }) => {
        record("subscription.update", arg);
        return { id: "sub-new", ...arg.data };
      },
      ...txOverrides.newPkgSubscription,
    },
    newPkgEvent: { create: async () => ({ id: "event-1" }) },
  };
  db.$transaction = async (fn: (client: typeof tx) => unknown) => fn(tx);

  return { calls, row: (id = "intent-1") => rows.get(id)! };
}

test("Chapa payment reconciliation", async (t) => {
  await t.test("records a failed Chapa payment as FAILED instead of PENDING", async () => {
    chapaReports("failed");
    fakeDatabase([intentRow()]);

    const result = await reconcileChapaPackagePayment(TX_REF);

    assert.equal(result.status, "FAILED");
  });

  await t.test("records a cancelled Chapa payment as CANCELLED", async () => {
    chapaReports("cancelled");
    fakeDatabase([intentRow()]);

    assert.equal((await reconcileChapaPackagePayment(TX_REF)).status, "CANCELLED");
  });

  await t.test("leaves an unpaid checkout PENDING", async () => {
    chapaReports("pending");
    fakeDatabase([intentRow({ status: "CREATED" })]);

    assert.equal((await reconcileChapaPackagePayment(TX_REF)).status, "PENDING");
  });

  await t.test("never downgrades a payment settled by a concurrent request", async () => {
    chapaReports("pending");
    const fake = fakeDatabase([intentRow()]);
    // Another request settles the payment between our read and our write.
    const originalUpdateMany = intentDelegate.updateMany as (arg: unknown) => Promise<unknown>;
    intentDelegate.updateMany = async (arg: unknown) => {
      fake.row().status = "SUCCEEDED";
      return originalUpdateMany(arg);
    };

    const result = await reconcileChapaPackagePayment(TX_REF);

    assert.equal(result.status, "SUCCEEDED");
  });

  await t.test("does not call Chapa when no hosted checkout was issued", async () => {
    const chapa = chapaReports("success");
    fakeDatabase([intentRow({ status: "FAILED", checkoutUrl: null })]);

    assert.equal((await reconcileChapaPackagePayment(TX_REF)).status, "FAILED");
    assert.equal(chapa.verified.length, 0);
  });

  await t.test("activates only the subscription opened by this checkout", async () => {
    chapaReports("success");
    const fake = fakeDatabase([intentRow()]);

    await reconcileChapaPackagePayment(TX_REF);

    const [lookup] = fake.calls["subscription.findFirst"] as Array<{ where: Row }>;
    assert.equal(lookup.where.checkoutSessionId, TX_REF, "unrelated pending requests must not be settled");
    const [created] = fake.calls["subscription.create"] as Array<{ data: Row }>;
    assert.equal(created.data.checkoutSessionId, TX_REF);
  });

  await t.test("records the charged ETB amount and preserves the USD catalog snapshot", async () => {
    chapaReports("success");
    const fake = fakeDatabase([intentRow()]);

    const result = await reconcileChapaPackagePayment(TX_REF);

    assert.equal(result.status, "SUCCEEDED");
    assert.equal(result.providerReference, `CHAPA-${TX_REF}`);
    const activation = (fake.calls["subscription.update"] as Array<{ data: Row }>)
      .find(call => call.data.status === "ACTIVE");
    assert.equal(activation?.data.paidAmount, 16125);
    assert.equal(activation?.data.paymentReference, `chapa:CHAPA-${TX_REF}`);
    const [created] = fake.calls["subscription.create"] as Array<{ data: Row }>;
    assert.equal(Number(created.data.price), 16125);
    assert.equal(created.data.currency, "ETB");
    assert.equal(Number(created.data.catalogPrice), 129);
    assert.equal(created.data.catalogCurrency, "USD");
    assert.equal(Number(created.data.exchangeRate), 125);
  });

  await t.test("flags a paid payment for review when activation cannot complete", async () => {
    chapaReports("success");
    fakeDatabase([intentRow()], {
      newPkgSubscription: { create: async () => { throw new Error("Selected package is not available."); } },
    });

    const result = await reconcileChapaPackagePayment(TX_REF);

    assert.equal(result.status, "NEEDS_REVIEW");
    assert.equal(result.providerReference, `CHAPA-${TX_REF}`, "the received payment must stay traceable");
    assert.match(String(result.failureReason), /activation failed/);
  });

  await t.test("rethrows transient database errors so Chapa retries the webhook", async () => {
    chapaReports("success");
    const fake = fakeDatabase([intentRow()], {
      newPkgSubscription: {
        create: async () => {
          throw new Prisma.PrismaClientKnownRequestError("Transaction conflict", { code: "P2034", clientVersion: "test" });
        },
      },
    });

    await assert.rejects(() => reconcileChapaPackagePayment(TX_REF), Prisma.PrismaClientKnownRequestError);
    assert.equal(fake.row().status, "PENDING");
  });

  await t.test("flags a successful payment for the wrong amount for review", async () => {
    chapaReports("success", "1.00");
    const fake = fakeDatabase([intentRow()]);

    const result = await reconcileChapaPackagePayment(TX_REF);

    assert.equal(result.status, "NEEDS_REVIEW");
    assert.equal(fake.calls["subscription.create"], undefined, "no access for a mismatched payment");
  });

  await t.test("leaves settled and in-review payments alone without calling Chapa", async () => {
    const chapa = chapaReports("success");
    fakeDatabase([intentRow({ status: "SUCCEEDED" })]);
    assert.equal((await reconcileChapaPackagePayment(TX_REF)).status, "SUCCEEDED");

    fakeDatabase([intentRow({ status: "NEEDS_REVIEW" })]);
    assert.equal((await reconcileChapaPackagePayment(TX_REF)).status, "NEEDS_REVIEW");
    assert.equal(chapa.verified.length, 0);
  });
});

test("Chapa checkouts Chapa can no longer take payment for", async (t) => {
  await t.test("closes a test-mode checkout verified with the live key as FAILED", async () => {
    chapaRefuses(401, "Secret key mode mismatch with transaction mode");
    fakeDatabase([intentRow()]);

    const result = await reconcileChapaPackagePayment(TX_REF);

    assert.equal(result.status, "FAILED");
    assert.match(String(result.failureReason), /other mode/);
  });

  await t.test("closes a checkout Chapa has no record of", async () => {
    chapaRefuses(400, "Invalid transaction reference");
    fakeDatabase([intentRow()]);

    assert.equal((await reconcileChapaPackagePayment(TX_REF)).status, "FAILED");
  });

  await t.test("keeps a just-opened checkout open while Chapa may not know it yet", async () => {
    chapaRefuses(400, "Invalid transaction reference");
    const fake = fakeDatabase([intentRow({ createdAt: new Date(Date.now() - 60_000) })]);

    await assert.rejects(() => reconcileChapaPackagePayment(TX_REF));
    assert.equal(fake.row().status, "PENDING");
  });

  await t.test("never closes payments because the API key itself is rejected", async () => {
    chapaRefuses(401, "Invalid API Key or User doesn't exist");
    const fake = fakeDatabase([intentRow()]);

    await assert.rejects(() => reconcileChapaPackagePayment(TX_REF));
    assert.equal(fake.row().status, "PENDING");
  });
});

test("Chapa reconciliation sweep", async (t) => {
  const now = new Date();
  const candidate = (id: string, ageMs: number) =>
    intentRow({ id, transactionReference: `te-sweep-${id}`, createdAt: new Date(now.getTime() - ageMs) });

  await t.test("settles paid payments and expires day-old unpaid ones", async () => {
    chapaReports({ "te-sweep-paid": "success", "te-sweep-stale": "pending", "te-sweep-fresh": "pending" });
    const fake = fakeDatabase([candidate("paid", HOUR), candidate("stale", 25 * HOUR), candidate("fresh", HOUR)]);

    const summary = await sweepChapaPayments(now);

    assert.equal(summary.checked, 3);
    assert.equal(summary.settled, 1);
    assert.equal(summary.expired, 1);
    assert.equal(fake.row("paid").status, "SUCCEEDED");
    assert.equal(fake.row("stale").status, "EXPIRED");
    assert.ok(fake.row("stale").providerCancelledAt instanceof Date, "the expired checkout is cancelled at Chapa");
    assert.equal(fake.row("fresh").status, "PENDING");
  });

  await t.test("reminds a seller who paid during onboarding but never created a workspace", async () => {
    chapaReports({});
    const fake = fakeDatabase([
      intentRow({
        id: "onboard",
        transactionReference: "te-onboard-0001",
        purpose: "SELLER_ONBOARDING",
        status: "SUCCEEDED",
        companyId: null,
        claimedAt: null,
        paidAt: new Date(now.getTime() - 30 * HOUR),
        onboardingDestination: "/onboarding/local-b2b",
        user: { email: "seller@example.com", name: "Seller" },
      }),
    ]);

    const summary = await sweepChapaPayments(now);

    assert.equal(summary.unclaimedReminders, 1);
    assert.ok(fake.row("onboard").claimReminderSentAt instanceof Date);
    assert.equal((await sweepChapaPayments(now)).unclaimedReminders, 0, "the reminder is sent once");
  });

  await t.test("keeps going when one payment cannot be verified", async () => {
    chapaReports({ "te-sweep-down": new Error("Chapa unavailable"), "te-sweep-paid": "success" });
    const fake = fakeDatabase([candidate("down", HOUR), candidate("paid", HOUR)]);

    const summary = await sweepChapaPayments(now);

    assert.equal(summary.errors, 1);
    assert.equal(summary.settled, 1);
    assert.equal(fake.row("down").status, "PENDING");
  });
});
