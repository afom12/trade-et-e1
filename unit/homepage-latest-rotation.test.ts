import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pickHomepageLatest, rotatingWindow, uniqueByName } from "../lib/homepage-latest-rotation";

const HOUR = 3_600_000;
const products = (n: number) => Array.from({ length: n }, (_, i) => ({ productName: `Product ${i}` }));
const names = (items: Array<{ productName?: string | null }>) => items.map((p) => p.productName);

describe("homepage latest rotation", () => {
  it("drops repeated names, keeping the newest", () => {
    assert.deepEqual(
      names(uniqueByName([{ productName: "Coffee" }, { productName: " coffee " }, { productName: "Tea" }, { productName: "" }])),
      ["Coffee", "Tea"],
    );
  });

  it("returns the whole pool when it is not bigger than the window", () => {
    assert.equal(rotatingWindow([1, 2, 3], 5, 0).length, 3);
  });

  it("moves the window every hour and wraps around the pool", () => {
    const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    assert.deepEqual(rotatingWindow(pool, 4, 0), [0, 1, 2, 3]);
    assert.deepEqual(rotatingWindow(pool, 4, 1 * HOUR), [4, 5, 6, 7]);
    assert.deepEqual(rotatingWindow(pool, 4, 2 * HOUR), [8, 9, 0, 1]);
    // Same hour, same products (cache and every visitor agree).
    assert.deepEqual(rotatingWindow(pool, 4, 2 * HOUR + 59 * 60_000), [8, 9, 0, 1]);
  });

  it("keeps the newest first (what mobile shows) and adds a distinct discover set", () => {
    const picked = pickHomepageLatest(products(100), 5 * HOUR, 24, 24);
    assert.equal(picked.length, 48);
    assert.deepEqual(names(picked.slice(0, 12)), names(products(12)));
    assert.ok(picked.slice(0, 24).every((p) => p.latestGroup === "newest"));
    assert.ok(picked.slice(24).every((p) => p.latestGroup === "discover"));
    // Discover products never repeat a newest product.
    const newest = new Set(names(picked.slice(0, 24)));
    assert.ok(picked.slice(24).every((p) => !newest.has(p.productName)));
  });

  it("works with a small catalog", () => {
    const picked = pickHomepageLatest(products(13), 0, 24, 24);
    assert.equal(picked.length, 13);
    assert.ok(picked.every((p) => p.latestGroup === "newest"));
  });
});
