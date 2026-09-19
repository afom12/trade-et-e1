import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  BUYER_PACKAGE_PURCHASES_ENABLED,
  FREE_BUYER_ACCESS,
  canPurchasePackageAudience,
} from "../lib/buyer-access-policy";

describe("free buyer access policy", () => {
  it("grants every buyer marketplace capability without a package", () => {
    assert.deepEqual(FREE_BUYER_ACCESS, {
      canPostRequests: true,
      canSaveProducts: true,
      canViewSupplierProfiles: true,
      canUnlockSupplierContacts: true,
      selfServeUnlock: true,
      canMessageSuppliers: true,
    });
  });

  it("retires buyer purchases while preserving seller monetization", () => {
    assert.equal(BUYER_PACKAGE_PURCHASES_ENABLED, false);
    assert.equal(canPurchasePackageAudience("BUYER"), false);
    assert.equal(canPurchasePackageAudience("SELLER"), true);
  });
});
