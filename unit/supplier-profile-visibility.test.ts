import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveSupplierProfileVisibility } from "../lib/supplier-profile-visibility";

describe("supplier profile visibility", () => {
  it("shows seller identities when the seller package includes profile access", () => {
    assert.deepEqual(
      resolveSupplierProfileVisibility({
        hasActiveBuyerGrant: false,
        sellerCanViewProfiles: true,
      }),
      { contactUnlocked: false, profileVisible: true }
    );
  });

  it("keeps buyer contact details tied to an active supplier grant", () => {
    assert.deepEqual(
      resolveSupplierProfileVisibility({
        hasActiveBuyerGrant: true,
        sellerCanViewProfiles: false,
      }),
      { contactUnlocked: true, profileVisible: true }
    );
    assert.deepEqual(
      resolveSupplierProfileVisibility({
        hasActiveBuyerGrant: false,
        sellerCanViewProfiles: false,
      }),
      { contactUnlocked: false, profileVisible: false }
    );
  });

  it("lets a buyer view a supplier profile without exposing private contacts", () => {
    assert.deepEqual(
      resolveSupplierProfileVisibility({
        hasActiveBuyerGrant: false,
        sellerCanViewProfiles: false,
        buyerCanViewProfiles: true,
      }),
      { contactUnlocked: false, profileVisible: true }
    );
  });

  it("opens published public profiles without unlocking private contacts", () => {
    assert.deepEqual(
      resolveSupplierProfileVisibility({
        hasActiveBuyerGrant: false,
        sellerCanViewProfiles: false,
        buyerCanViewProfiles: false,
        isPublishedPublic: true,
      }),
      { contactUnlocked: false, profileVisible: true }
    );

  });

  it("reveals supplier profiles and contacts when the seller package includes contact access", () => {
    assert.deepEqual(
      resolveSupplierProfileVisibility({
        hasActiveBuyerGrant: false,
        sellerCanViewProfiles: false,
        sellerCanAccessSupplierContacts: true,
      }),
      { contactUnlocked: true, profileVisible: true }
    );
  });
});
