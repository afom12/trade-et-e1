import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SELLER_MARKETPLACE_HOME_HREF } from "../lib/dashboard-navigation";

describe("seller dashboard navigation", () => {
  it("routes the desktop Home action to the International B2B marketplace", () => {
    assert.equal(SELLER_MARKETPLACE_HOME_HREF, "/marketplace/b2b/products?audience=SELLER");
  });
});
