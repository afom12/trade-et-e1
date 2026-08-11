import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolvePackageAudience } from "../lib/package-catalog-context";

describe("package catalog audience", () => {
  it("forces buyer packages for buyer-only accounts", () => {
    assert.equal(
      resolvePackageAudience({
        requestedAudience: "SELLER",
        hasBuyerWorkspace: true,
        hasSellerWorkspace: false,
      }),
      "BUYER"
    );
  });

  it("forces seller packages for seller-only accounts", () => {
    assert.equal(
      resolvePackageAudience({
        requestedAudience: "BUYER",
        hasBuyerWorkspace: false,
        hasSellerWorkspace: true,
      }),
      "SELLER"
    );
  });

  it("preserves active workspace context for multi-role accounts", () => {
    assert.equal(
      resolvePackageAudience({
        requestedAudience: "SELLER",
        hasBuyerWorkspace: true,
        hasSellerWorkspace: true,
      }),
      "SELLER"
    );
    assert.equal(
      resolvePackageAudience({
        requestedAudience: "BUYER",
        hasBuyerWorkspace: true,
        hasSellerWorkspace: true,
      }),
      "BUYER"
    );
  });

  it("opens the requested buyer catalog for a feature-driven marketplace action", () => {
    assert.equal(
      resolvePackageAudience({
        requestedAudience: "BUYER",
        hasBuyerWorkspace: false,
        hasSellerWorkspace: true,
        preserveRequestedAudience: true,
      }),
      "BUYER"
    );
  });
});
