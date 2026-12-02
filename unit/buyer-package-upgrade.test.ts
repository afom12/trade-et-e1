import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isValidBuyerPackageUpgrade,
  recommendBuyerPackage,
  recommendPackageForFeature,
  shouldPresentCurrentPackageInsteadOfUpgrade,
} from "../lib/buyer-package-upgrade";

describe("buyer package upgrades", () => {
  const starter = {
    id: "starter",
    price: 100,
    maxRequests: 5,
    buyerCanPostRequests: true,
    buyerCanViewSupplierProfiles: false,
    buyerCanUnlockSupplierContacts: false,
  };

  it("recommends the lowest-priced package containing the requested feature", () => {
    const recommended = recommendBuyerPackage(
      [
        { ...starter, id: "premium", price: 500, buyerCanViewSupplierProfiles: true },
        { ...starter, id: "growth", price: 250, buyerCanViewSupplierProfiles: true },
      ],
      "buyerCanViewSupplierProfiles",
      starter
    );

    assert.equal(recommended?.id, "growth");
  });

  it("rejects replacements that remove a feature or reduce an allowance", () => {
    assert.equal(
      isValidBuyerPackageUpgrade(
        { ...starter, buyerCanPostRequests: true },
        { ...starter, id: "loses-feature", buyerCanPostRequests: false, buyerCanViewSupplierProfiles: true }
      ),
      false
    );
    assert.equal(
      isValidBuyerPackageUpgrade(starter, {
        ...starter,
        id: "lower-limit",
        maxRequests: 2,
        buyerCanViewSupplierProfiles: true,
      }),
      false
    );
  });

  it("accepts a replacement that preserves access and improves a capability", () => {
    assert.equal(
      isValidBuyerPackageUpgrade(starter, {
        ...starter,
        id: "upgrade",
        price: 200,
        buyerCanViewSupplierProfiles: true,
      }),
      true
    );
  });

  it("rejects equal- and lower-priced replacements even when they add a feature", () => {
    assert.equal(
      isValidBuyerPackageUpgrade(starter, {
        ...starter,
        id: "equal-price",
        buyerCanViewSupplierProfiles: true,
      }),
      false,
    );
    assert.equal(
      isValidBuyerPackageUpgrade(starter, {
        ...starter,
        id: "lower-price",
        price: 50,
        buyerCanViewSupplierProfiles: true,
      }),
      false,
    );
  });

  it("recommends the lowest seller package with supplier contact access", () => {
    assert.equal(
      recommendPackageForFeature(
        [
          { id: "seller-premium", price: 9000, sellerCanAccessSupplierContacts: true },
          { id: "seller-growth", price: 4000, sellerCanAccessSupplierContacts: true },
        ],
        "sellerCanAccessSupplierContacts"
      )?.id,
      "seller-growth"
    );
  });

  it("shows buyer upgrades when the active package lacks the requested contact feature", () => {
    assert.equal(
      shouldPresentCurrentPackageInsteadOfUpgrade({
        status: "ACTIVE",
        currentPackageIncludesFeature: false,
        forceUpgrade: false,
      }),
      false,
    );
  });

  it("shows upgrades when an included contact allowance has been exhausted", () => {
    assert.equal(
      shouldPresentCurrentPackageInsteadOfUpgrade({
        status: "ACTIVE",
        currentPackageIncludesFeature: true,
        forceUpgrade: true,
      }),
      false,
    );
  });

  it("does not create a duplicate request while an upgrade is pending", () => {
    assert.equal(
      shouldPresentCurrentPackageInsteadOfUpgrade({
        status: "PENDING",
        currentPackageIncludesFeature: false,
        forceUpgrade: true,
      }),
      true,
    );
  });
});
