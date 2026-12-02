import test from "node:test";
import assert from "node:assert/strict";

import { parseProductPageQuery } from "../lib/validation/product-query";

test("product page query parsing", async (t) => {
  await t.test("accepts q as a public search alias", () => {
    const parsed = parseProductPageQuery(new URLSearchParams("q=coffee&limit=12"));

    assert.equal(parsed.success, true);
    if (!parsed.success) return;
    assert.equal(parsed.data.search, "coffee");
    assert.equal(parsed.data.limit, 12);
  });

  await t.test("prefers the explicit search parameter over q", () => {
    const parsed = parseProductPageQuery(new URLSearchParams("search=sesame&q=coffee"));

    assert.equal(parsed.success, true);
    if (!parsed.success) return;
    assert.equal(parsed.data.search, "sesame");
  });
});
