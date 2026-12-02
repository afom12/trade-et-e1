import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPackageFeatures } from "../lib/new-pkgcontroller/package-features";
import { planSchema } from "../lib/new-pkgcontroller/policy";
import { initialPlans } from "../lib/new-pkgcontroller/catalog";

describe("published package inclusions", () => {
  it("uses the image's Local B2B and shop wording without unrelated free services", () => {
    assert.deepEqual(getPackageFeatures("local-b2b-1m")!.features.map(f => f.label), [
      "Business profile", "Up to 50 product listings", "Local B2B visibility", "Buyer inquiries",
      "RFQ access", "Business verification", "Analytics dashboard", "Customer support",
    ]);
    assert.deepEqual(getPackageFeatures("local-shop-6m")!.features.map(f => f.label), [
      "Online shop profile", "Up to 200 products", "Product prices & orders", "Customer inquiries",
      "Shop location & contact", "Promotions & discounts", "Analytics dashboard", "Customer support",
    ]);
    for (const slug of ["local-b2b-1m", "local-shop-1m"]) {
      const services = getPackageFeatures(slug)!.services;
      assert.equal(services.includes("BASIC_SUPPORT"), false);
      assert.equal(services.includes("BROWSE_MARKETPLACE"), false);
    }
  });
  it("keeps each image column concise while granting explicitly inherited services", () => {
    const slugs = ["free", "local-b2b-1m", "local-shop-1m", "africa-b2b-1m", "international-b2b-1m", "all-access-1m"];
    assert.deepEqual(slugs.map(slug => getPackageFeatures(slug)!.features.length), [5, 8, 8, 8, 8, 9]);
    assert.deepEqual(slugs.map(slug => getPackageFeatures(slug)!.maxListings), [3, 50, 200, 150, 300, 500]);
    const all = getPackageFeatures("all-access-12m")!;
    assert.equal(all.services.includes("SHOP_PROFILE"), true);
    assert.equal(all.services.includes("B2B_MATCHMAKING"), true);
    assert.equal(all.services.includes("DEDICATED_ACCOUNT_SUPPORT"), true);
    assert.equal(getPackageFeatures("africa-b2b-6m")!.services.includes("BUSINESS_VERIFICATION"), true);
    for (const plan of initialPlans) assert.deepEqual(plan.services, getPackageFeatures(plan.slug)!.services);
  });
  it("accepts edited canonical services and limits without applying template defaults", () => {
    const edited = planSchema.parse({ ...initialPlans[1], services: ["BASIC_SUPPORT"], maxListings: 999 });
    assert.deepEqual(edited.services, ["BASIC_SUPPORT"]);
    assert.equal(edited.maxListings, 999);
    assert.equal(planSchema.safeParse({ ...edited, services: [] }).success, false);
    assert.equal(planSchema.safeParse({ ...edited, services: ["UNKNOWN"] }).success, false);
    assert.equal(planSchema.safeParse({ ...edited, services: ["BASIC_SUPPORT", "BASIC_SUPPORT"] }).success, false);
  });
});
