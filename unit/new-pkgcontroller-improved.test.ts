import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  doMarketplacesOverlap,
  effectiveStatus,
  isAllAccessPlan,
  isLeapYear,
  planSchema,
  termEnd,
  validateCoverage,
} from "../lib/new-pkgcontroller/policy";
import {
  canTransition,
  getNextStatus,
  isIdempotentReplay,
  InvalidStateTransitionError,
} from "../lib/new-pkgcontroller/state-machine";
import { hasAdminPermission } from "../lib/new-pkgcontroller/rbac";
import { initialPlans } from "../lib/new-pkgcontroller/catalog";

describe("State Machine transitions and idempotency", () => {
  it("allows valid transitions through the lifecycle", () => {
    assert.equal(canTransition("PENDING", "APPROVE"), true);
    assert.equal(getNextStatus("PENDING", "APPROVE"), "ACTIVE");

    assert.equal(canTransition("PENDING", "REJECT"), true);
    assert.equal(getNextStatus("PENDING", "REJECT"), "REJECTED");

    assert.equal(canTransition("ACTIVE", "CANCEL"), true);
    assert.equal(getNextStatus("ACTIVE", "CANCEL"), "CANCELLED");

    assert.equal(canTransition("ACTIVE", "REPLACE"), true);
    assert.equal(getNextStatus("ACTIVE", "REPLACE"), "REPLACED");

    assert.equal(canTransition("ACTIVE", "EXPIRE"), true);
    assert.equal(getNextStatus("ACTIVE", "EXPIRE"), "EXPIRED");
  });

  it("strictly rejects invalid transitions", () => {
    assert.equal(canTransition("CANCELLED", "APPROVE"), false);
    assert.equal(canTransition("REJECTED", "APPROVE"), false);
    assert.equal(canTransition("REPLACED", "CANCEL"), false);
    assert.equal(canTransition("EXPIRED", "APPROVE"), false);

    assert.throws(
      () => getNextStatus("CANCELLED", "APPROVE"),
      InvalidStateTransitionError
    );
  });

  it("handles double-submit and idempotency correctly", () => {
    // Already approved with same payment reference
    const active = { status: "ACTIVE", paymentReference: "TX-12345", paidAmount: 1500 };
    assert.equal(isIdempotentReplay(active, "APPROVE", { paymentReference: "TX-12345", paidAmount: 1500 }), true);
    assert.equal(isIdempotentReplay(active, "APPROVE", { paymentReference: "DIFFERENT-REF", paidAmount: 1500 }), false);

    // Already rejected
    const rejected = { status: "REJECTED" };
    assert.equal(isIdempotentReplay(rejected, "REJECT"), true);

    // Already cancelled
    const cancelled = { status: "CANCELLED" };
    assert.equal(isIdempotentReplay(cancelled, "CANCEL"), true);
  });
});

describe("Month-end expiration, calendar math, and leap years", () => {
  it("correctly identifies leap years across centuries", () => {
    assert.equal(isLeapYear(2024), true);
    assert.equal(isLeapYear(2028), true);
    assert.equal(isLeapYear(2026), false);
    assert.equal(isLeapYear(2027), false);
    assert.equal(isLeapYear(2000), true); // Leap century
    assert.equal(isLeapYear(2100), false); // Century not divisible by 400
  });

  it("calculates calendar month boundaries without skewing UTC hours", () => {
    // Jan 31 in leap year (2028) -> Feb 29
    const leapStart = new Date("2028-01-31T14:45:30.123Z");
    const leap1m = termEnd(leapStart, 1);
    assert.equal(leap1m?.toISOString(), "2028-02-29T14:45:30.123Z");

    // Jan 31 in non-leap year (2027) -> Feb 28
    const nonLeapStart = new Date("2027-01-31T10:00:00.000Z");
    const nonLeap1m = termEnd(nonLeapStart, 1);
    assert.equal(nonLeap1m?.toISOString(), "2027-02-28T10:00:00.000Z");

    // Feb 29 leap year + 12 months -> Feb 28 following year
    const feb29 = new Date("2028-02-29T23:59:59.999Z");
    const annual = termEnd(feb29, 12);
    assert.equal(annual?.toISOString(), "2029-02-28T23:59:59.999Z");

    // Aug 31 + 6 months -> Feb 28 (or 29)
    const aug31 = new Date("2026-08-31T08:15:00.000Z");
    const semiAnnual = termEnd(aug31, 6);
    assert.equal(semiAnnual?.toISOString(), "2027-02-28T08:15:00.000Z");

    // Oct 31 + 1 month -> Nov 30 (30 days in Nov)
    const oct31 = new Date("2026-10-31T12:00:00.000Z");
    const nov30 = termEnd(oct31, 1);
    assert.equal(nov30?.toISOString(), "2026-11-30T12:00:00.000Z");
  });

  it("treats zero-month free plans as never expiring", () => {
    assert.equal(termEnd(new Date(), 0), null);
  });
});

describe("Marketplace overlap, coverage, and replacement rules", () => {
  it("determines marketplace overlap accurately", () => {
    assert.equal(doMarketplacesOverlap(["LOCAL_B2B"], ["LOCAL_B2B"]), true);
    assert.equal(doMarketplacesOverlap(["LOCAL_B2B"], ["LOCAL_SHOP"]), false);
    assert.equal(doMarketplacesOverlap(["LOCAL_B2B", "AFRICA_B2B"], ["AFRICA_B2B"]), true);
    assert.equal(doMarketplacesOverlap(["LOCAL_SHOP"], ["AFRICA_B2B", "INTERNATIONAL_B2B"]), false);
  });

  it("recognizes All Access as covering every platform marketplace", () => {
    assert.equal(
      isAllAccessPlan(["LOCAL_SHOP", "LOCAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"]),
      true
    );
    assert.equal(isAllAccessPlan(["LOCAL_B2B", "LOCAL_SHOP"]), false);
  });

  it("allows disjoint marketplace subscriptions without cross-cancellation", () => {
    // If company has LOCAL_SHOP active, and requests LOCAL_B2B, they are disjoint:
    const activeShop = ["LOCAL_SHOP"];
    const newLocalB2B = ["LOCAL_B2B"];
    assert.equal(doMarketplacesOverlap(activeShop, newLocalB2B), false);
  });

  it("validates bundle selection and coverage integrity", () => {
    const local = { marketplaces: ["LOCAL_B2B"] };
    const africa = { marketplaces: ["AFRICA_B2B"] };
    const all = { marketplaces: ["LOCAL_SHOP", "LOCAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"] };

    // Disjoint plans covering selection
    assert.equal(validateCoverage(["LOCAL_B2B", "AFRICA_B2B"], [local, africa]), true);

    // All Access covers multiple markets
    assert.equal(validateCoverage(["LOCAL_B2B", "AFRICA_B2B"], [all]), true);

    // Conflicting overlapping plans rejected
    assert.equal(validateCoverage(["LOCAL_B2B"], [all, local]), false);
  });
});

describe("RBAC permission rules", () => {
  it("grants all package manager permissions to admin role", () => {
    const adminUser = { id: "admin-1", role: "admin" };
    assert.equal(hasAdminPermission(adminUser, "PACKAGE_VIEW"), true);
    assert.equal(hasAdminPermission(adminUser, "PACKAGE_MANAGE"), true);
    assert.equal(hasAdminPermission(adminUser, "SUBSCRIPTION_VIEW"), true);
    assert.equal(hasAdminPermission(adminUser, "SUBSCRIPTION_APPROVE"), true);
    assert.equal(hasAdminPermission(adminUser, "SUBSCRIPTION_CANCEL"), true);
    assert.equal(hasAdminPermission(adminUser, "REVENUE_VIEW"), true);
  });

  it("enforces granular permissions when user is not superadmin", () => {
    const viewer = { id: "user-1", role: "staff", permissions: ["PACKAGE_VIEW", "SUBSCRIPTION_VIEW"] };
    assert.equal(hasAdminPermission(viewer, "PACKAGE_VIEW"), true);
    assert.equal(hasAdminPermission(viewer, "SUBSCRIPTION_VIEW"), true);
    assert.equal(hasAdminPermission(viewer, "PACKAGE_MANAGE"), false);
    assert.equal(hasAdminPermission(viewer, "SUBSCRIPTION_APPROVE"), false);
    assert.equal(hasAdminPermission(viewer, "SUBSCRIPTION_CANCEL"), false);
    assert.equal(hasAdminPermission(viewer, "REVENUE_VIEW"), false);
  });

  it("denies access to unauthorized non-admin users", () => {
    const regularUser = { id: "user-2", role: "buyer" };
    assert.equal(hasAdminPermission(regularUser, "PACKAGE_VIEW"), false);
    assert.equal(hasAdminPermission(regularUser, "REVENUE_VIEW"), false);
  });
});

describe("Effective status and replaced subscriptions", () => {
  it("treats REPLACED status as inactive without altering historical sales", () => {
    const now = new Date("2026-09-24T12:00:00Z");
    const replaced = {
      status: "REPLACED",
      startDate: new Date("2026-09-01T00:00:00Z"),
      endDate: new Date("2026-09-24T12:00:00Z"),
    };
    assert.equal(effectiveStatus(replaced, now), "REPLACED");
  });
});

describe("Revenue separation for ETB and USD", () => {
  it("keeps ETB and USD currency models segregated", () => {
    const etbPlans = initialPlans.filter(p => p.currency === "ETB");
    const usdPlans = initialPlans.filter(p => p.currency === "USD");
    assert.equal(etbPlans.length, 7); // Free + 3 Local B2B + 3 Local Shop
    assert.equal(usdPlans.length, 9); // 3 Africa + 3 Int B2B + 3 All Access
    for (const p of etbPlans) assert.equal(p.currency, "ETB");
    for (const p of usdPlans) assert.equal(p.currency, "USD");
  });
});

describe("Manual and custom billing term validation", () => {
  it("accepts custom manual billing terms like 3, 9, 24, 36 months", () => {
    const basePlan = {
      slug: "custom-quarterly",
      name: "Custom Quarterly",
      description: "Quarterly package",
      marketplaces: ["LOCAL_B2B"],
      price: 4500,
      currency: "ETB",
      termMonths: 3,
      maxListings: 100,
      services: ["BUSINESS_PROFILE", "POST_PRODUCTS"],
      isActive: true,
    };

    const parsed = planSchema.safeParse(basePlan);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.termMonths, 3);
    }

    // 2 Years (24 months)
    const twoYear = planSchema.safeParse({ ...basePlan, slug: "custom-2y", termMonths: 24, price: 30000 });
    assert.equal(twoYear.success, true);

    // Negative months or decimal months rejected
    assert.equal(planSchema.safeParse({ ...basePlan, termMonths: -1 }).success, false);
    assert.equal(planSchema.safeParse({ ...basePlan, termMonths: 2.5 }).success, false);

    // Paid lifetime plan (termMonths === 0 with price > 0) rejected
    assert.equal(planSchema.safeParse({ ...basePlan, price: 500, termMonths: 0 }).success, false);
    // Free lifetime plan (price === 0 and termMonths === 0) accepted
    assert.equal(planSchema.safeParse({ ...basePlan, price: 0, termMonths: 0 }).success, true);
  });
});

