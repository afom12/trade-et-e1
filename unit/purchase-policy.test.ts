import test from "node:test";
import assert from "node:assert/strict";
import {
  comparePackageLevel,
  decidePurchase,
  gatewayAmounts,
  purchaseFields,
  RENEWAL_WINDOW_DAYS,
  unusedCreditEtb,
  type HeldPackage,
  type PlanTerms,
} from "../lib/new-pkgcontroller/purchase-policy";

const DAY = 86_400_000;
const RATE = 125;
const now = new Date("2026-10-22T12:00:00Z");

const localMonthly: PlanTerms = {
  id: "local-m", name: "Local B2B (Monthly)", marketplaces: ["LOCAL_B2B"], services: ["POST"],
  maxListings: 100, termMonths: 1, termDays: 0, price: 3000, currency: "ETB",
};
const localYearly: PlanTerms = { ...localMonthly, id: "local-y", name: "Local B2B (Yearly)", termMonths: 12, price: 30000 };
const allAccess: PlanTerms = {
  id: "all", name: "All Access", marketplaces: ["LOCAL_B2B", "GLOBAL_MARKET"], services: ["POST", "LEADS"],
  maxListings: 500, termMonths: 1, termDays: 0, price: 100, currency: "USD",
};
const global: PlanTerms = { ...localMonthly, id: "global", name: "Global Market", marketplaces: ["GLOBAL_MARKET"] };

function holding(plan: PlanTerms, start: Date, end: Date | null, overrides: Partial<HeldPackage> = {}): HeldPackage {
  return {
    id: `held-${plan.id}`, planId: plan.id, planName: plan.name, marketplaces: plan.marketplaces, services: plan.services,
    maxListings: plan.maxListings, termMonths: plan.termMonths, termDays: plan.termDays, price: plan.price,
    currency: plan.currency, paidAmount: plan.price, startDate: start, endDate: end, ...overrides,
  };
}

test("package level comparison", () => {
  assert.equal(comparePackageLevel(allAccess, holding(localMonthly, now, null)), "HIGHER");
  assert.equal(comparePackageLevel(localYearly, holding(localMonthly, now, null)), "HIGHER", "a longer term is an upgrade");
  assert.equal(comparePackageLevel(localMonthly, holding(localMonthly, now, null)), "SAME");
  assert.equal(comparePackageLevel(localMonthly, holding(allAccess, now, null)), "LOWER");
  assert.equal(comparePackageLevel(global, holding(localMonthly, now, null)), "LOWER", "a different marketplace is not an upgrade");
});

test("purchase decisions", async (t) => {
  await t.test("nothing held: a new purchase at full price", () => {
    const quote = decidePurchase(localMonthly, [], now, RATE);
    assert.equal(quote.kind, "NEW");
    assert.equal(quote.blocked, null);
    assert.deepEqual(quote.amounts, { chapaEtb: 3000, stripeUsd: 24, chapaAvailable: true });
  });

  await t.test("packages on other marketplaces are held side by side", () => {
    const held = [holding(global, new Date(now.getTime() - 5 * DAY), new Date(now.getTime() + 25 * DAY))];
    assert.equal(decidePurchase(localMonthly, held, now, RATE).kind, "NEW");
  });

  await t.test("the same package cannot be paid for twice mid-term", () => {
    const end = new Date(now.getTime() + 20 * DAY);
    const quote = decidePurchase(localMonthly, [holding(localMonthly, new Date(now.getTime() - 10 * DAY), end)], now, RATE);
    assert.equal(quote.blocked?.code, "ALREADY_ACTIVE");
    assert.equal(quote.blocked?.availableFrom, new Date(end.getTime() - RENEWAL_WINDOW_DAYS * DAY).toISOString());
    assert.equal(quote.amounts, null);
  });

  await t.test("renewal opens in the last 14 days and starts when the current term ends", () => {
    const end = new Date(now.getTime() + 5 * DAY);
    const quote = decidePurchase(localMonthly, [holding(localMonthly, new Date(now.getTime() - 25 * DAY), end)], now, RATE);
    assert.equal(quote.kind, "RENEWAL");
    assert.equal(quote.blocked, null);
    assert.equal(quote.startsAt, end.toISOString());
    assert.equal(quote.amounts?.chapaEtb, 3000, "a renewal is full price");
  });

  await t.test("only one renewal can be scheduled", () => {
    const end = new Date(now.getTime() + 5 * DAY);
    const held = [
      holding(localMonthly, new Date(now.getTime() - 25 * DAY), end),
      holding(localMonthly, end, new Date(end.getTime() + 30 * DAY), { id: "renewal" }),
    ];
    assert.equal(decidePurchase(localMonthly, held, now, RATE).blocked?.code, "RENEWAL_SCHEDULED");
  });

  await t.test("downgrades and sideways moves are refused", () => {
    const held = [holding(allAccess, new Date(now.getTime() - DAY), new Date(now.getTime() + 29 * DAY))];
    assert.equal(decidePurchase(localMonthly, held, now, RATE).blocked?.code, "NOT_AN_UPGRADE");
  });

  await t.test("an upgrade credits the unused time of the package it replaces", () => {
    // Half of a 3,000 ETB month is unused: 1,500 ETB credit.
    const held = [holding(localMonthly, new Date(now.getTime() - 15 * DAY), new Date(now.getTime() + 15 * DAY))];
    const quote = decidePurchase(allAccess, held, now, RATE);
    assert.equal(quote.kind, "UPGRADE");
    assert.equal(quote.creditEtb, 1500);
    assert.deepEqual(quote.replaces.map(r => r.id), ["held-local-m"]);
    // 100 USD = 12,500 ETB list; minus 1,500 ETB credit.
    assert.deepEqual(quote.amounts, { chapaEtb: 11_000, stripeUsd: 88, chapaAvailable: true });
    assert.deepEqual(purchaseFields(quote, "USD", RATE), {
      purchaseKind: "UPGRADE",
      replacesSubscriptionIds: ["held-local-m"],
      scheduledStartAt: null,
      upgradeCredit: 12,
    });
  });

  await t.test("an upgrade also replaces a paid renewal that has not started, crediting it in full", () => {
    const end = new Date(now.getTime() + 5 * DAY);
    const held = [
      holding(localMonthly, new Date(now.getTime() - 25 * DAY), end),
      holding(localMonthly, end, new Date(end.getTime() + 30 * DAY), { id: "renewal" }),
    ];
    const quote = decidePurchase(localYearly, held, now, RATE);
    assert.equal(quote.kind, "UPGRADE");
    assert.equal(quote.replaces.find(r => r.id === "renewal")?.creditEtb, 3000);
  });

  await t.test("a free plan is refused while paid access exists", () => {
    const free = { ...localMonthly, id: "free", price: 0 };
    const held = [holding(localMonthly, now, new Date(now.getTime() + 10 * DAY))];
    assert.equal(decidePurchase(free, held, now, RATE).blocked?.code, "FREE_WITH_PAID_ACCESS");
  });
});

test("an upgrade fully covered by credit still lists what it replaces", () => {
  // A 3,000 ETB plan against two barely-used 3,000 ETB packages: credit exceeds the price.
  const cheapUpgrade: PlanTerms = { ...localMonthly, id: "local-plus", maxListings: 150 };
  const held = [
    holding(localMonthly, new Date(now.getTime() - DAY), new Date(now.getTime() + 29 * DAY)),
    holding(localMonthly, new Date(now.getTime() - DAY), new Date(now.getTime() + 29 * DAY), { id: "held-2" }),
  ];
  const quote = decidePurchase(cheapUpgrade, held, now, RATE);
  assert.equal(quote.blocked?.code, "CREDIT_COVERS_PRICE");
  assert.deepEqual(quote.replaces.map(r => r.id), ["held-local-m", "held-2"]);
});

test("upgrade credit", () => {
  const usdHeld = holding(allAccess, new Date(now.getTime() - 10 * DAY), new Date(now.getTime() + 10 * DAY));
  assert.equal(unusedCreditEtb(usdHeld, now, RATE), 6250, "half of 100 USD at 125 ETB/USD");
  assert.equal(unusedCreditEtb(holding(localMonthly, now, null), now, RATE), 0, "no end date, no pro-rated credit");
  assert.equal(gatewayAmounts({ price: 12_000_000, currency: "ETB" }, 0, RATE).chapaAvailable, false, "above Chapa's cap");
});
