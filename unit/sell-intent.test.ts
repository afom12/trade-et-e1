import test from "node:test";
import assert from "node:assert/strict";
import { readSellIntent, sellIntentHref } from "../lib/sell-intent";

test("Sell intent survives sign-in and opens the journey on the same page", async (t) => {
  await t.test("adds the intent and keeps the page's own filters", () => {
    assert.equal(
      sellIntentHref("/marketplace/b2b/products?category=coffee", "international_b2b"),
      "/marketplace/b2b/products?category=coffee&sell=1&sell_market=international_b2b",
    );
    assert.equal(sellIntentHref("/"), "/?sell=1");
  });

  await t.test("ignores an unknown marketplace", () => {
    assert.equal(sellIntentHref("/", "moon_market"), "/?sell=1");
    assert.deepEqual(readSellIntent("sell=1&sell_market=moon_market"), { market: null, rest: "" });
  });

  await t.test("reads the intent and returns the rest of the query", () => {
    assert.deepEqual(readSellIntent("category=coffee&sell=1&sell_market=local_b2b"), { market: "local_b2b", rest: "category=coffee" });
    assert.equal(readSellIntent("category=coffee"), null);
  });
});
