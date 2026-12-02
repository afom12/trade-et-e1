import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groupPackageOffers, initialPlans, marketplaceOffers } from "../lib/new-pkgcontroller/catalog";
import { effectiveStatus, planPatchSchema, planSchema, requestSchema, reviewSchema, termEnd, validateCoverage } from "../lib/new-pkgcontroller/policy";

describe("new pkgcontroller pricing image", () => {
  it("places created packages only inside their selected marketplace sections", () => {
    const local = { slug: "custom-local", marketplaces: ["LOCAL_B2B"], isActive: true };
    const multi = { slug: "custom-multi", marketplaces: ["AFRICA_B2B", "INTERNATIONAL_B2B"], isActive: true };
    const archived = { ...local, slug: "archived", isActive: false };
    const plans = [local, multi, archived, ...initialPlans];
    assert.deepEqual(marketplaceOffers("local-b2b", plans), [local, archived]);
    assert.deepEqual(marketplaceOffers("africa-b2b", plans), [multi]);
    assert.deepEqual(marketplaceOffers("international-b2b", plans), [multi]);
    assert.deepEqual(marketplaceOffers("local-shop", plans), []);
    assert.deepEqual(marketplaceOffers("free", plans), []);
    assert.deepEqual(marketplaceOffers("all-access", plans), []);
    const allAccess = { slug: "custom-all", marketplaces: ["LOCAL_SHOP", "LOCAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"], isActive: true };
    assert.deepEqual(marketplaceOffers("all-access", [...plans, allAccess]), [allAccess]);
    assert.deepEqual(marketplaceOffers("local-b2b", [{ ...local, marketplaces: ["LOCAL_SHOP"] }]), []);
  });
  it("shows five static marketplaces and All Access, grouping configured terms and preserving saved values", () => {
    const saved = initialPlans.map((plan, i) => ({ ...plan, id: String(i), isActive: false, price: plan.price + 1 }));
    const groups = groupPackageOffers([...saved.reverse(), { ...saved[0], slug: "custom-plan" }]);
    assert.deepEqual(groups.map(group => group.name), ["Local B2B", "Local Shop (B2C)", "Africa B2B", "International B2B", "All Access", "Global Market"]);
    assert.deepEqual(groups.map(group => group.offers.length), [3, 3, 3, 3, 3, 0]);
    assert.deepEqual(groups[0].offers.map(offer => offer.plan?.termMonths), [1, 6, 12]);
    assert.equal(groups[0].offers[0].plan?.price, 1501);
    assert.equal(groups[0].offers[0].plan?.isActive, false);
    assert.deepEqual(groups[4].offers.map(offer => offer.plan?.termMonths), [1, 6, 12]);
    assert.deepEqual(groups[4].offers.map(offer => offer.plan?.price), [130, 650, 1100]);
    const empty = groupPackageOffers([]);
    assert.equal(empty.length, 6);
    assert.equal(empty[0].offers[0].plan, undefined);
    assert.equal(empty[0].offers[0].defaultPlan.price, 1500);
    assert.equal(empty[4].offers[0].defaultPlan.slug, "all-access-1m");
  });
  it("contains all 16 valid offers with the published term prices", () => {
    assert.equal(initialPlans.length, 16);
    for (const plan of initialPlans) assert.equal(planSchema.safeParse(plan).success, true, plan.slug);
    const expected: Record<string, number[]> = {
      "local-b2b": [1500, 7500, 12000], "local-shop": [2500, 12500, 20000],
      "africa-b2b": [49, 249, 449], "international-b2b": [79, 399, 699], "all-access": [129, 649, 1099],
    };
    for (const [slug, prices] of Object.entries(expected)) {
      assert.deepEqual([1, 6, 12].map(m => initialPlans.find(p => p.slug === `${slug}-${m}m`)!.price), prices);
    }
    assert.equal(initialPlans[0].maxListings, 3);
    assert.equal(initialPlans.find(p => p.slug === "all-access-1m")!.maxListings, 500);
  });
  it("rejects paid lifetime offers, unknown features and fractional cents", () => {
    const plan = initialPlans[0];
    for (const changes of [{ price: 5 }, { services: ["UNLIMITED_EVERYTHING"] }, { termMonths: 1, price: 5.123 }, { marketplaces: ["LOCAL_B2B", "LOCAL_B2B"] }]) {
      assert.equal(planSchema.safeParse({ ...plan, ...changes }).success, false);
    }
  });
  it("does not reactivate archived packages during unrelated partial edits", () => {
    assert.deepEqual(planPatchSchema.parse({ name: "Renamed package" }), { name: "Renamed package" });
    assert.equal(planPatchSchema.safeParse({}).success, false);
    assert.equal(planPatchSchema.safeParse({ unrecognized: true }).success, false);
    const changes = planPatchSchema.parse({ name: "Renamed package" });
    assert.equal(planSchema.parse({ ...initialPlans[0], isActive: false, ...changes }).isActive, false);
  });
});

describe("market selection and request boundaries", () => {
  it("requires a marketplace for package creation and rejects removing all marketplaces", () => {
    const invalid = planSchema.safeParse({ ...initialPlans[0], marketplaces: [] });
    assert.equal(invalid.success, false);
    if (!invalid.success) assert.equal(invalid.error.issues[0].message, "Select at least one marketplace for this package.");
    assert.equal(planPatchSchema.safeParse({ marketplaces: [] }).success, false);
    assert.equal(planSchema.safeParse({ ...initialPlans[0], marketplaces: ["LOCAL_B2B"] }).success, true);
    assert.equal(planSchema.safeParse({ ...initialPlans[0], marketplaces: ["LOCAL_B2B", "AFRICA_B2B"] }).success, true);
    assert.equal(planSchema.safeParse({ ...initialPlans[0], marketplaces: ["GLOBAL_MARKET"] }).success, true);
    assert.equal(planSchema.safeParse({ ...initialPlans[0], marketplaces: ["CUSTOM_MARKET"] }).success, false);
  });
  const local = { marketplaces: ["LOCAL_B2B"] };
  const africa = { marketplaces: ["AFRICA_B2B"] };
  it("accepts separate packages covering all selected markets", () => {
    assert.equal(validateCoverage(["LOCAL_B2B", "AFRICA_B2B"], [local, africa]), true);
  });
  it("accepts All Access by itself, but rejects overlapping or missing coverage", () => {
    const all = initialPlans.find(p => p.slug === "all-access-1m")!;
    assert.equal(validateCoverage(["LOCAL_B2B", "AFRICA_B2B"], [all]), true);
    assert.equal(validateCoverage(["LOCAL_B2B"], [all, local]), false);
    assert.equal(validateCoverage(["LOCAL_B2B", "AFRICA_B2B"], [local]), false);
    assert.equal(validateCoverage(["LOCAL_B2B"], [local, africa]), false);
  });
  it("rejects client-injected prices, status and duplicate plan IDs", () => {
    const request = { companyId: "company", requestKey: "098fc82b-3ee9-4a2f-8af2-bf4e9f605bf9", marketplaces: ["LOCAL_B2B"], planIds: ["plan"] };
    assert.equal(requestSchema.safeParse(request).success, true);
    for (const changes of [{ price: 1 }, { status: "ACTIVE" }, { planIds: ["plan", "plan"] }, { marketplaces: [] }]) {
      assert.equal(requestSchema.safeParse({ ...request, ...changes }).success, false);
    }
  });
});

describe("activation windows and approval input", () => {
  it("clamps month ends and preserves the UTC time", () => {
    assert.equal(termEnd(new Date("2028-01-31T15:30:00Z"), 1)!.toISOString(), "2028-02-29T15:30:00.000Z");
    assert.equal(termEnd(new Date("2028-02-29T15:30:00Z"), 12)!.toISOString(), "2029-02-28T15:30:00.000Z");
    assert.equal(termEnd(new Date(), 0), null);
  });
  it("denies pending, future, expired and cancelled access", () => {
    const now = new Date("2026-09-23T12:00:00Z");
    const base = { status: "ACTIVE", startDate: new Date("2026-09-01"), endDate: null };
    assert.equal(effectiveStatus(base, now), "ACTIVE");
    assert.equal(effectiveStatus({ ...base, status: "PENDING" }, now), "PENDING");
    assert.equal(effectiveStatus({ ...base, endDate: now }, now), "EXPIRED");
    assert.equal(effectiveStatus({ ...base, startDate: new Date("2026-10-01") }, now), "PENDING");
    assert.equal(effectiveStatus({ ...base, status: "CANCELLED" }, now), "CANCELLED");
  });
  it("requires payment amount for approval and a reason for cancellation", () => {
    assert.equal(reviewSchema.safeParse({ id: "s", action: "APPROVE" }).success, false);
    assert.equal(reviewSchema.safeParse({ id: "s", action: "APPROVE", paidAmount: 49, paymentReference: "BANK-42", paidAt: "2026-09-23T12:00:00Z" }).success, true);
    assert.equal(reviewSchema.safeParse({ id: "s", action: "CANCEL" }).success, false);
    assert.equal(reviewSchema.safeParse({ id: "s", action: "DELETE", note: "Remove" }).success, false);
  });
});
