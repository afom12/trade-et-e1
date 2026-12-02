import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolvePackageAudience } from "../lib/package-catalog-context";

describe("package catalog audience", () => {
  it("resolves commercial packages exclusively to SELLER", () => {
    assert.equal(
      resolvePackageAudience({
        requestedAudience: "BUYER",
        hasBuyerWorkspace: true,
        hasSellerWorkspace: false,
      }),
      "SELLER"
    );
    assert.equal(
      resolvePackageAudience({
        requestedAudience: "SELLER",
        hasBuyerWorkspace: false,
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
      "SELLER"
    );
  });
});
