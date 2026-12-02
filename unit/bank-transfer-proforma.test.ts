import test from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { convertUsdToEtb, getExchangeRate } from "../lib/currency-formatting";
import { HttpError } from "../lib/new-pkgcontroller/errors";
import { getBankTransferConfig, parseBankTransferAccounts } from "../lib/payments/bank-transfer/config";
import {
  PROFORMA_EVENT_ACTION,
  buildProforma,
  proformaNumber,
  requestBankTransferProforma,
} from "../lib/payments/bank-transfer/proforma";

type Row = Record<string, unknown>;
type Delegate = Record<string, unknown>;

const db = prisma as unknown as Record<string, Delegate> & { $transaction: unknown };
const stubbed: Array<[Delegate, string, unknown]> = [];
const originalTransaction = db.$transaction;
const originalAccounts = process.env.BANK_TRANSFER_ACCOUNTS;

function stub(delegate: Delegate, method: string, fn: unknown) {
  stubbed.push([delegate, method, delegate[method]]);
  delegate[method] = fn;
}

test.afterEach(() => {
  for (const [delegate, method, original] of stubbed.splice(0).reverse()) delegate[method] = original;
  db.$transaction = originalTransaction;
  if (originalAccounts === undefined) delete process.env.BANK_TRANSFER_ACCOUNTS;
  else process.env.BANK_TRANSFER_ACCOUNTS = originalAccounts;
});

const account = {
  bankName: "Commercial Bank of Ethiopia",
  accountName: "TradeEthiopia PLC",
  accountNumber: "1000999888777",
  currency: "ETB",
};

const company = {
  legalName: "Abyssinia Trading PLC",
  tinNumber: "0012345678",
  addressLine1: "Bole Road",
  city: "Addis Ababa",
  countryCode: "ET",
  email: "finance@abyssinia.example",
  phone: "+251911000000",
};

test("bank transfer configuration", async (t) => {
  await t.test("parses configured receiving accounts and ignores invalid JSON", () => {
    assert.deepEqual(parseBankTransferAccounts(JSON.stringify([account])), [account]);
    assert.deepEqual(parseBankTransferAccounts(undefined), []);
    assert.deepEqual(parseBankTransferAccounts("{not json"), []);
    assert.deepEqual(parseBankTransferAccounts(JSON.stringify([{ bankName: "X" }])), []);
  });

  await t.test("falls back to safe defaults", () => {
    const config = getBankTransferConfig({ SALES_DESK_EMAIL: "not-an-email", PROFORMA_VALIDITY_DAYS: "900" });
    assert.equal(config.salesEmail, null);
    assert.equal(config.validityDays, 7);
    assert.equal(config.salesPhone, "9665");
    assert.deepEqual(config.accounts, []);
  });
});

test("proforma invoice", async (t) => {
  await t.test("numbers invoices from the issue date and subscription id", () => {
    assert.equal(proformaNumber("cmabc123xyz9876", new Date("2026-10-21T09:00:00Z")), "PF-20261021-3XYZ9876");
  });

  await t.test("prices USD packages in ETB and holds the price for the validity window", () => {
    const issuedAt = new Date("2026-10-21T09:00:00Z");
    const proforma = buildProforma(
      {
        subscriptionId: "sub_00000001",
        source: "manager",
        status: "PENDING",
        issuedAt,
        itemName: "Global Market (Yearly)",
        itemDescription: "Global Market · 12 months",
        amount: 100_000,
        currency: "USD",
        company,
        exchangeRate: 125,
      },
      { ...getBankTransferConfig({}), accounts: [account as never] },
    );

    assert.equal(proforma.payment.reference, proforma.number);
    assert.deepEqual(proforma.etbEquivalent, { amount: 12_500_000, exchangeRate: 125 });
    assert.equal(proforma.validUntil, new Date(issuedAt.getTime() + 7 * 86_400_000).toISOString());
    assert.equal(proforma.billTo.address, "Bole Road, Addis Ababa, ET");
    assert.equal(proforma.payment.accounts.length, 1);
  });

  await t.test("keeps the exchange rate captured when the invoice was issued", () => {
    const proforma = buildProforma({
      subscriptionId: "sub_00000002",
      source: "manager",
      status: "PENDING",
      issuedAt: new Date(),
      itemName: "Plan",
      itemDescription: "",
      amount: 100,
      currency: "USD",
      company,
      metadata: { proformaNumber: "PF-20260101-AAAAAAAA", amountEtb: 12_000, exchangeRate: 120 },
      exchangeRate: 125,
    });
    assert.equal(proforma.number, "PF-20260101-AAAAAAAA");
    assert.deepEqual(proforma.etbEquivalent, { amount: 12_000, exchangeRate: 120 });
  });
});

const user = { id: "user-1", name: "Hana Bekele" };
const input = { companyId: "company-1", packageId: "plan-global" };
const plan = {
  id: "plan-global",
  name: "Global Market (Yearly)",
  marketplaces: ["GLOBAL_MARKET"],
  price: new Prisma.Decimal("11111111.00"),
  currency: "USD",
  termMonths: 12,
  termDays: 0,
  maxListings: 100,
  services: [],
  isActive: true,
};

function subscriptionRow(overrides: Row = {}) {
  return {
    id: "sub-new-0001",
    companyId: "company-1",
    planId: plan.id,
    planName: plan.name,
    marketplaces: plan.marketplaces,
    price: plan.price,
    currency: plan.currency,
    termMonths: 12,
    termDays: 0,
    status: "PENDING",
    createdAt: new Date("2026-10-21T09:00:00Z"),
    company,
    events: [],
    ...overrides,
  };
}

function setup(options: { role?: string; existing?: Row | null; countryCode?: string } = {}) {
  process.env.BANK_TRANSFER_ACCOUNTS = JSON.stringify([account]);
  const calls: Record<string, unknown[]> = {};
  const record = (name: string, arg: unknown) => { (calls[name] ??= []).push(arg); };
  const events: Row[] = [];

  stub(db.companyMember, "findUnique", async () => ({ status: "ACTIVE", role: options.role ?? "OWNER" }));
  stub(db.servicePackage, "findFirst", async () => null);
  // No open Chapa checkouts to re-check with Chapa before paying.
  stub(db.chapaPaymentIntent, "findMany", async () => []);
  stub(db.platformCommercialPolicy, "findUnique", async () => null);
  stub(db.newPkgPlan, "findFirst", async () => plan);
  stub(db.newPkgSubscription, "findFirst", async () => options.existing ?? null);
  stub(db.newPkgSubscription, "findUnique", async () => subscriptionRow({
    id: options.existing?.id ?? "sub-new-0001",
    events: events.map(event => ({ ...event })),
  }));

  const tx = {
    $executeRaw: async () => 1,
    newPkgSubscription: {
      findMany: async () => [],
      findFirst: async () => null,
      create: async (arg: { data: Row }) => { record("subscription.create", arg); return subscriptionRow(); },
    },
    newPkgPlan: { findMany: async () => [plan] },
    company: { findUnique: async () => ({ countryCode: options.countryCode ?? "ET" }) },
    // No open card or Chapa checkouts for the one-open-payment guard.
    chapaPaymentIntent: { findMany: async () => [] },
    newPkgEvent: {
      create: async (arg: { data: Row }) => { record("event.create", arg); events.push(arg.data); return arg.data; },
    },
    user: { findMany: async () => [] },
    notification: { createMany: async () => ({ count: 0 }) },
  };
  db.$transaction = async (fn: (client: typeof tx) => unknown) => fn(tx);
  return calls;
}

test("bank transfer intake", async (t) => {
  await t.test("files a manual request and records the issued proforma in the same transaction", async () => {
    const calls = setup();

    const { proforma, created } = await requestBankTransferProforma(user, { ...input, purchaseOrder: "PO-77" });

    assert.equal(created, true);
    assert.equal(calls["subscription.create"]?.length, 1);
    const [event] = calls["event.create"] as Array<{ data: Row & { metadata: Row } }>;
    assert.equal(event.data.action, PROFORMA_EVENT_ACTION);
    assert.equal(event.data.metadata.purchaseOrder, "PO-77");
    assert.equal(event.data.metadata.amountEtb, convertUsdToEtb(11_111_111, getExchangeRate()));
    assert.equal(proforma.number, event.data.metadata.proformaNumber);
    assert.equal(proforma.purchaseOrder, "PO-77");
    assert.equal(proforma.payment.accounts[0].accountNumber, account.accountNumber);
  });

  await t.test("returns the existing proforma instead of filing a duplicate request", async () => {
    const calls = setup({ existing: { id: "sub-existing-01" } });

    const { proforma, created } = await requestBankTransferProforma(user, input);

    assert.equal(created, false);
    assert.equal(proforma.subscriptionId, "sub-existing-01");
    assert.equal(calls["subscription.create"], undefined);
  });

  await t.test("refuses bank transfer for a business registered outside Ethiopia", async () => {
    const calls = setup({ countryCode: "KE" });

    await assert.rejects(
      () => requestBankTransferProforma(user, input),
      (error: unknown) => error instanceof HttpError && error.status === 403 && /only available to businesses registered in Ethiopia/.test(error.message),
    );
    assert.equal(calls["subscription.create"], undefined);
  });

  await t.test("only company owners and admins can request an invoice", async () => {
    setup({ role: "MEMBER" });

    await assert.rejects(
      () => requestBankTransferProforma(user, input),
      (error: unknown) => error instanceof HttpError && error.status === 403,
    );
  });
});
