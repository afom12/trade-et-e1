import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { convertUsdToEtb, getExchangeRate } from "../lib/currency-formatting";
import { HttpError } from "../lib/new-pkgcontroller/errors";
import { ChapaAmountLimitError, ChapaApiError, createChapaPackageCheckout } from "../lib/payments/chapa";

type Row = Record<string, unknown>;
type Delegate = Record<string, unknown>;

const db = prisma as unknown as Record<string, Delegate> & { $transaction: unknown };
const stubbed: Array<[Delegate, string, unknown]> = [];
const originalFetch = globalThis.fetch;
const originalSecret = process.env.CHAPA_SECRET_KEY;
const originalTransaction = db.$transaction;

function stub(delegate: Delegate, method: string, fn: unknown) {
  stubbed.push([delegate, method, delegate[method]]);
  delegate[method] = fn;
}

test.afterEach(() => {
  for (const [delegate, method, original] of stubbed.splice(0).reverse()) delegate[method] = original;
  db.$transaction = originalTransaction;
  globalThis.fetch = originalFetch;
  if (originalSecret === undefined) delete process.env.CHAPA_SECRET_KEY;
  else process.env.CHAPA_SECRET_KEY = originalSecret;
});

const input = {
  userId: "user-1",
  email: "seller@example.com",
  name: "Abebe Kebede",
  companyId: "company-1",
  packageId: "plan-usd",
  returnPath: "/dashboard/packages",
  baseUrl: "https://trade.example",
};

function usdPlan(overrides: Row = {}) {
  return {
    id: "plan-usd",
    name: "All Access (Monthly)",
    marketplaces: ["LOCAL_B2B"],
    price: new Prisma.Decimal("129.00"),
    currency: "USD",
    isActive: true,
    ...overrides,
  };
}

/** Wires the catalog lookups, the company lock, and Chapa's initialize endpoint. */
function setup(options: { plan?: Row; pending?: Row[]; existing?: Row | null; chapa?: () => Response; countryCode?: string } = {}) {
  process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-example";
  const calls: Record<string, unknown[]> = {};
  const record = (name: string, arg: unknown) => { (calls[name] ??= []).push(arg); };

  stub(db.servicePackage, "findFirst", async () => null);
  // No open Chapa checkouts to re-check with Chapa before paying.
  stub(db.chapaPaymentIntent, "findMany", async () => []);
  stub(db.company, "findUnique", async () => ({ email: null, countryCode: options.countryCode ?? "ET" }));
  stub(db.platformCommercialPolicy, "findUnique", async () => null);
  stub(db.newPkgPlan, "findFirst", async () => options.plan ?? usdPlan());
  stub(db.newPkgSubscription, "findMany", async () => options.pending ?? []);
  stub(db.chapaPaymentIntent, "update", async (arg: unknown) => { record("intent.update", arg); return {}; });

  const plan = options.plan ?? usdPlan();
  const expectedAmount = new Prisma.Decimal(
    (String(plan.currency) === "USD" ? convertUsdToEtb(Number(plan.price), getExchangeRate()) : Number(plan.price)).toFixed(2),
  );
  // Pending requests and open checkouts the one-open-payment guard sees.
  const pendingRows = (options.pending ?? []).map(row => ({
    id: "pending-1",
    planId: "plan-other",
    planName: "Other package",
    marketplaces: ["LOCAL_B2B"],
    price: new Prisma.Decimal("100.00"),
    currency: "ETB",
    status: "PENDING",
    checkoutSessionId: null,
    createdAt: new Date(Date.now() - 60 * 60_000),
    ...row,
  }));
  const openIntents = options.existing
    ? [{
        id: "intent-open",
        companyId: "company-1",
        purpose: "PACKAGE_PURCHASE",
        newPkgPlanIds: ["plan-usd"],
        amount: expectedAmount,
        currency: "ETB",
        createdAt: new Date(),
        ...options.existing,
      }]
    : [];

  const tx = {
    $executeRaw: async () => { record("lock", true); return 1; },
    chapaPaymentIntent: {
      findMany: async () => openIntents,
      updateMany: async (arg: unknown) => { record("intent.updateMany", arg); return { count: 1 }; },
      create: async (arg: { data: Row }) => {
        record("intent.create", arg);
        return { id: "intent-new", ...arg.data };
      },
    },
    newPkgSubscription: {
      // ACTIVE = packages the company holds (none here); otherwise pending requests.
      findMany: async ({ where }: { where: Row }) => (where.status === "ACTIVE" ? [] : pendingRows),
      findFirst: async () => pendingRows[0] ?? null,
    },
    newPkgPlan: { findMany: async () => [plan] },
    company: { findUnique: async () => ({ countryCode: options.countryCode ?? "ET" }) },
  };
  db.$transaction = async (fn: (client: typeof tx) => unknown) => fn(tx);

  globalThis.fetch = async (_url, init) => {
    record("chapa.initialize", JSON.parse(String(init?.body)));
    return options.chapa?.() ?? Response.json({ status: "success", data: { checkout_url: "https://checkout.chapa.co/new" } });
  };
  return calls;
}

test("Chapa package checkout", async (t) => {
  await t.test("opens a new checkout under the company lock with a server-side ETB price", async () => {
    const calls = setup();

    const result = await createChapaPackageCheckout(input);

    assert.equal(result.checkoutUrl, "https://checkout.chapa.co/new");
    assert.ok(calls.lock, "must hold the company lock while reserving the payment");
    const [created] = calls["intent.create"] as Array<{ data: Row }>;
    assert.equal(Number(created.data.amount), convertUsdToEtb(129, getExchangeRate()));
    assert.deepEqual(created.data.newPkgPlanIds, ["plan-usd"]);
    const [sent] = calls["chapa.initialize"] as Array<Row & { customization: Row }>;
    assert.equal(sent.callback_url, "https://trade.example/api/payments/chapa/callback");
    assert.match(
      String(sent.return_url),
      /^https:\/\/trade\.example\/api\/payments\/chapa\/return\/te-[A-Za-z0-9-]+$/,
    );
    assert.equal(String(sent.return_url).includes("?"), false, "Chapa return URL must not contain query separators");
    assert.equal(sent.customization.description, "All Access Monthly");
    const [update] = calls["intent.update"] as Array<{ data: Row }>;
    assert.equal(update.data.status, "PENDING");
  });

  await t.test("trying again closes the open checkout and opens a fresh one (a cancelled link is never reused)", async () => {
    const calls = setup({
      existing: { status: "PENDING", checkoutUrl: "https://checkout.chapa.co/open", transactionReference: "te-open-0001" },
    });
    globalThis.fetch = async (url, init) => {
      if (String(url).includes("/transaction/cancel/te-open-0001")) {
        (calls["chapa.cancel"] ??= []).push(true);
        return Response.json({ status: "success" });
      }
      (calls["chapa.initialize"] ??= []).push(JSON.parse(String(init?.body)));
      return Response.json({ status: "success", data: { checkout_url: "https://checkout.chapa.co/new" } });
    };

    const result = await createChapaPackageCheckout(input);

    assert.equal(result.checkoutUrl, "https://checkout.chapa.co/new");
    assert.ok(calls["chapa.cancel"], "the open checkout is cancelled at Chapa first");
    assert.equal((calls["intent.updateMany"]?.[0] as { data: Row }).data.status, "CANCELLED");
    assert.ok(calls["intent.create"], "a fresh checkout is created");
  });

  await t.test("rejects a duplicate while another request is still opening the checkout", async () => {
    setup({ existing: { status: "CREATED", checkoutUrl: null, transactionReference: "te-inflight-01" } });

    await assert.rejects(
      () => createChapaPackageCheckout(input),
      (error: unknown) => error instanceof HttpError && error.status === 409,
    );
  });

  await t.test("opens Chapa checkout for a local ETB package without manual approval", async () => {
    const calls = setup({ plan: usdPlan({ currency: "ETB", price: new Prisma.Decimal("1500.00") }) });

    await createChapaPackageCheckout(input);

    const [created] = calls["intent.create"] as Array<{ data: Row }>;
    assert.equal(Number(created.data.amount), 1500);
  });

  await t.test("refuses Chapa for a business registered outside Ethiopia before reserving a payment", async () => {
    const calls = setup({ countryCode: "KE", plan: usdPlan({ marketplaces: ["GLOBAL_MARKET"] }) });

    await assert.rejects(
      () => createChapaPackageCheckout(input),
      (error: unknown) => error instanceof HttpError && error.status === 403 && /Please pay by card/.test(error.message),
    );
    assert.equal(calls["intent.create"], undefined);
    assert.equal(calls["chapa.initialize"], undefined);
  });

  await t.test("refuses a local marketplace package for a business registered outside Ethiopia", async () => {
    const calls = setup({ countryCode: "US" });

    await assert.rejects(
      () => createChapaPackageCheckout(input),
      (error: unknown) => error instanceof HttpError && error.status === 403 && /Local Shop and Local B2B/.test(error.message),
    );
    assert.equal(calls["intent.create"], undefined);
  });

  await t.test("rejects a purchase above the Chapa cap with a structured limit error", async () => {
    const calls = setup({ plan: usdPlan({ price: new Prisma.Decimal("11111111.00") }) });

    await assert.rejects(
      () => createChapaPackageCheckout(input),
      (error: unknown) => {
        assert.ok(error instanceof ChapaAmountLimitError);
        assert.equal(error.status, 400);
        assert.deepEqual(error.toJSON(), {
          error: error.message,
          code: "CHAPA_LIMIT_EXCEEDED",
          amountEtb: convertUsdToEtb(11111111, getExchangeRate()),
          limitEtb: 9_999_999.99,
        });
        return true;
      },
    );
    assert.equal(calls["intent.create"], undefined, "no payment intent is reserved above the cap");
  });

  await t.test("rejects a purchase overlapping a request awaiting admin approval", async () => {
    setup({ pending: [{ paymentMethod: "MANUAL", paymentReference: null }] });

    await assert.rejects(
      () => createChapaPackageCheckout(input),
      (error: unknown) => error instanceof HttpError && error.status === 409,
    );
  });

  await t.test("marks the payment FAILED when Chapa refuses the checkout", async () => {
    const calls = setup({ chapa: () => Response.json({ status: "failed", message: "Invalid email" }, { status: 400 }) });

    await assert.rejects(() => createChapaPackageCheckout(input), ChapaApiError);
    const [update] = calls["intent.update"] as Array<{ data: Row }>;
    assert.equal(update.data.status, "FAILED");
  });
});
