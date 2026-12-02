import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isEstablishedSellerAccount } from "../lib/seller-account-status";

describe("established seller account resolution", () => {
  it("recognizes sellers by role string", () => {
    assert.equal(isEstablishedSellerAccount(null, "SELLER"), true);
    assert.equal(isEstablishedSellerAccount(null, "SUPPLIER"), true);
    assert.equal(isEstablishedSellerAccount(null, "EXPORTER"), true);
    assert.equal(isEstablishedSellerAccount(null, "WHOLESALER"), true);
    assert.equal(isEstablishedSellerAccount(null, "seller"), true);
  });

  it("recognizes established sellers with active companies", () => {
    assert.equal(
      isEstablishedSellerAccount({ authenticated: true, hasCompany: true, isSeller: false }, "BUYER"),
      true
    );
    assert.equal(
      isEstablishedSellerAccount({ authenticated: true, hasCompany: true, isSeller: true }, "USER"),
      true
    );
  });

  it("recognizes sellers identified by the seller-status API payload", () => {
    assert.equal(
      isEstablishedSellerAccount({ authenticated: true, hasCompany: false, isSeller: true }, null),
      true
    );
  });

  it("returns false for pure buyers without a seller company or role", () => {
    assert.equal(
      isEstablishedSellerAccount({ authenticated: true, hasCompany: false, isSeller: false }, "BUYER"),
      false
    );
    assert.equal(
      isEstablishedSellerAccount({ authenticated: true, hasCompany: false, isSeller: false }, "USER"),
      false
    );
    assert.equal(isEstablishedSellerAccount(null, "BUYER"), false);
    assert.equal(isEstablishedSellerAccount(null, null), false);
  });
});
