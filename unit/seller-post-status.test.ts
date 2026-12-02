import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sellerPostStatus } from "../lib/listing-options";

const live = { hasActiveSubscription: true, canPostProducts: true, hasMarketplaceVisibility: true };

describe("Seller post status from package access", () => {
  it("publishes straight to the marketplace when the package grants posting and visibility", () => {
    assert.equal(sellerPostStatus(live), "APPROVED");
  });

  it("sends the post to review without an active package", () => {
    assert.equal(sellerPostStatus({ ...live, hasActiveSubscription: false }), "PENDING");
  });

  it("sends the post to review when the package lacks posting or marketplace visibility", () => {
    assert.equal(sellerPostStatus({ ...live, canPostProducts: false }), "PENDING");
    assert.equal(sellerPostStatus({ ...live, hasMarketplaceVisibility: false }), "PENDING");
  });
});
