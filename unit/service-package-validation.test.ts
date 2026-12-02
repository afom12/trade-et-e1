import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { servicePackageCreateSchema } from "../lib/validation/service-package";

const baseBuyerPackage = {
  slug: "buyer-sourcing-test",
  name: "Buyer Sourcing Test",
  description: "Buyer entitlement validation",
  price: 100,
  currency: "ETB",
  durationDays: 30,
  maxRequests: 5,
  track: "INTERNATIONAL_B2B",
  audience: "BUYER",
};

describe("buyer service-package validation", () => {
  it("keeps buyer features off unless the admin selects them", () => {
    const parsed = servicePackageCreateSchema.parse(baseBuyerPackage);
    assert.equal(parsed.buyerCanPostRequests, false);
    assert.equal(parsed.buyerCanMessageSuppliers, false);
    assert.equal(parsed.buyerCanViewSupplierProfiles, false);
    assert.equal(parsed.buyerCanUnlockSupplierContacts, false);
    assert.equal(parsed.buyerSelfServeUnlock, false);
    assert.equal(parsed.buyerCanSaveProducts, false);
  });

  it("accepts independently selected buyer features", () => {
    const parsed = servicePackageCreateSchema.parse({
      ...baseBuyerPackage,
      buyerCanPostRequests: true,
      buyerCanMessageSuppliers: true,
      buyerCanViewSupplierProfiles: true,
      buyerCanUnlockSupplierContacts: false,
      buyerCanSaveProducts: true,
    });
    assert.equal(parsed.buyerCanPostRequests, true);
    assert.equal(parsed.buyerCanMessageSuppliers, true);
    assert.equal(parsed.buyerCanViewSupplierProfiles, true);
    assert.equal(parsed.buyerCanUnlockSupplierContacts, false);
    assert.equal(parsed.buyerCanSaveProducts, true);
  });
});

describe("seller service-package validation", () => {
  const sellerPackage = {
    ...baseBuyerPackage,
    slug: "seller-package-test",
    audience: "SELLER",
  };

  it("keeps paid seller features off unless the admin selects them", () => {
    const parsed = servicePackageCreateSchema.parse(sellerPackage);
    assert.equal(parsed.sellerCanPostProducts, false);
    assert.equal(parsed.sellerCanMessage, false);
    assert.equal(parsed.sellerCanViewProfiles, false);
    assert.equal(parsed.sellerCanAccessSupplierContacts, false);
    assert.equal(parsed.sellerCanReceiveInquiries, false);
    assert.equal(parsed.sellerCanRespondDemands, false);
    assert.equal(parsed.companyProfileVisibility, false);
  });

  it("accepts independently selected seller features", () => {
    const parsed = servicePackageCreateSchema.parse({
      ...sellerPackage,
      sellerCanPostProducts: true,
      sellerCanMessage: true,
      sellerCanViewProfiles: false,
      sellerCanAccessSupplierContacts: true,
    });
    assert.equal(parsed.sellerCanPostProducts, true);
    assert.equal(parsed.sellerCanMessage, true);
    assert.equal(parsed.sellerCanViewProfiles, false);
    assert.equal(parsed.sellerCanAccessSupplierContacts, true);
  });
});
