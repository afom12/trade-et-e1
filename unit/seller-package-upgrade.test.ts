import assert from "node:assert/strict";
import test from "node:test";
import { isValidSellerPackageUpgrade } from "../lib/seller-package-upgrade";

const current = {
  id: "package-2",
  price: "26000",
  maxRequests: 12,
  maxListings: 5,
  maxTeamMembers: 10,
  leadAccess: true,
  analyticsAccess: true,
  marketplaceVisibility: true,
  sellerCanPostProducts: true,
  sellerCanMessage: true,
};

test("accepts a higher seller package that preserves and improves access", () => {
  assert.equal(isValidSellerPackageUpgrade(current, {
    ...current, id: "package-3", price: "45000", maxRequests: 15, sellerCanViewProfiles: true,
  }), true);
});

test("rejects current, lower-priced, and capability-reducing seller packages", () => {
  assert.equal(isValidSellerPackageUpgrade(current, current), false);
  assert.equal(isValidSellerPackageUpgrade(current, { ...current, id: "package-1", price: "16000" }), false);
  assert.equal(isValidSellerPackageUpgrade(current, {
    ...current, id: "package-6", price: "290000", analyticsAccess: false,
  }), false);
});
