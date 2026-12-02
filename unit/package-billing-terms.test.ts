import assert from "node:assert/strict";
import { test } from "node:test";
import { marketplaces, planPatchSchema, planSchema, termDaysLabel, termEnd } from "../lib/new-pkgcontroller/policy";
import { getPackageFeatures, standardServicesFor } from "../lib/new-pkgcontroller/package-features";
import { term } from "../features/package-manager/shared";
import { formatTerm } from "../lib/seller-package-cart";

const base = {
  slug: "local-b2b-starter-1w-a1b2c3",
  name: "Local B2B Starter",
  description: "Weekly trial package",
  marketplaces: ["LOCAL_B2B"],
  price: 300,
  currency: "ETB" as const,
  termMonths: 0,
  termDays: 7,
  maxListings: 10,
  services: ["POST_PRODUCTS" as const],
};

test("day-based terms end exactly N days later; month terms are unchanged", () => {
  const start = new Date("2026-10-08T10:00:00.000Z");
  assert.equal(termEnd(start, 0, 7)?.toISOString(), "2026-10-15T10:00:00.000Z");
  assert.equal(termEnd(start, 0, 1)?.toISOString(), "2026-10-09T10:00:00.000Z");
  assert.equal(termEnd(start, 3)?.toISOString(), "2027-01-08T10:00:00.000Z");
  assert.equal(termEnd(start, 0, 0), null);
});

test("weekly and custom-day packages validate; months and days cannot be mixed", () => {
  assert.equal(planSchema.parse(base).termDays, 7);
  assert.equal(planSchema.parse({ ...base, termDays: 45 }).termDays, 45);
  assert.equal(planSchema.parse({ ...base, termDays: undefined, termMonths: 3 }).termDays, 0);
  assert.equal(planSchema.safeParse({ ...base, termMonths: 1, termDays: 7 }).success, false);
  assert.equal(planSchema.safeParse({ ...base, termDays: 3651 }).success, false);
});

test("no expiry is only allowed for free packages", () => {
  assert.equal(planSchema.safeParse({ ...base, termDays: 0 }).success, false);
  assert.equal(planSchema.safeParse({ ...base, termDays: 0, price: 0 }).success, true);
});

test("partial edits never reset an existing day-based term", () => {
  const patch = planPatchSchema.parse({ price: 500 });
  assert.equal("termDays" in patch, false);
});

test("new packages get the standard services for their marketplaces", () => {
  const local = getPackageFeatures("local-b2b-1m")!.services;
  assert.deepEqual(standardServicesFor(["LOCAL_B2B"], marketplaces, false), local);
  assert.deepEqual(standardServicesFor([...marketplaces], marketplaces, false), getPackageFeatures("all-access-1m")!.services);
  assert.deepEqual(standardServicesFor(["LOCAL_B2B"], marketplaces, true), getPackageFeatures("free")!.services);
  const combined = standardServicesFor(["LOCAL_B2B", "LOCAL_SHOP"], marketplaces, false);
  assert.ok(combined.includes("RFQ_ACCESS") && combined.includes("SHOP_PROFILE"));
  assert.equal(new Set(combined).size, combined.length);
});

test("term labels show days and weeks, and keep existing month labels", () => {
  assert.equal(termDaysLabel(7), "1 week");
  assert.equal(termDaysLabel(14), "2 weeks");
  assert.equal(termDaysLabel(1), "1 day");
  assert.equal(termDaysLabel(10), "10 days");
  assert.equal(term(1), "Monthly");
  assert.equal(term(6), "6 months");
  assert.equal(term(12), "Annual");
  assert.equal(term(0), "Forever");
  assert.equal(term(0, 7), "1 week");
  assert.equal(formatTerm(0, 30), "30 days");
  assert.equal(formatTerm(1), "Monthly");
});
