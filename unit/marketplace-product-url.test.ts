import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getMarketplaceProductUrl } from "../lib/marketplace-product-url";

describe("marketplace product URLs", () => {
  it("builds detail routes for every marketplace", () => {
    assert.equal(getMarketplaceProductUrl("africa", "coffee-1"), "/marketplace/africa/product/coffee-1");
    assert.equal(getMarketplaceProductUrl("b2b", "coffee-1"), "/marketplace/b2b/product/coffee-1");
    assert.equal(getMarketplaceProductUrl("local", "coffee-1"), "/marketplace/local/product/coffee-1");
    assert.equal(getMarketplaceProductUrl("global", "coffee-1"), "/global/product/coffee-1");
  });

  it("encodes product IDs before placing them in a route", () => {
    assert.equal(getMarketplaceProductUrl("local", "item/one two"), "/marketplace/local/product/item%2Fone%20two");
  });
});
