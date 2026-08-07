import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseProductPageQuery } from "../lib/validation/product-query";

describe("product page query parser", () => {
  it("accepts q as the public search alias", () => {
    const parsed = parseProductPageQuery(new URLSearchParams("q=goat&limit=30"));

    assert.equal(parsed.success, true);
    if (!parsed.success) return;
    assert.equal(parsed.data.search, "goat");
  });

  it("prefers explicit search when both search names are present", () => {
    const parsed = parseProductPageQuery(new URLSearchParams("search=coffee&q=goat"));

    assert.equal(parsed.success, true);
    if (!parsed.success) return;
    assert.equal(parsed.data.search, "coffee");
  });
});
