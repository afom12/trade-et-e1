import test from "node:test";
import assert from "node:assert/strict";
import { pickListingsMarketplace } from "../lib/listings-default-marketplace";
import type { Marketplace } from "../lib/new-pkgcontroller/policy";

const ETHIOPIA: Marketplace[] = ["LOCAL_B2B", "LOCAL_SHOP", "INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"];
const ABROAD: Marketplace[] = ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"];

test("My Listings opening tab", async (t) => {
  await t.test("opens where the products are when the usual tab is empty", () => {
    assert.equal(pickListingsMarketplace({ preferred: "LOCAL_B2B", allowed: ETHIOPIA, counts: { LOCAL_SHOP: 3 } }), "LOCAL_SHOP");
  });

  await t.test("keeps the usual tab when it has products", () => {
    assert.equal(pickListingsMarketplace({ preferred: "LOCAL_B2B", allowed: ETHIOPIA, counts: { LOCAL_B2B: 1, LOCAL_SHOP: 9 } }), "LOCAL_B2B");
  });

  await t.test("picks the marketplace with the most products; ties keep the tab order", () => {
    assert.equal(pickListingsMarketplace({ preferred: "LOCAL_B2B", allowed: ETHIOPIA, counts: { AFRICA_B2B: 2, INTERNATIONAL_B2B: 5 } }), "INTERNATIONAL_B2B");
    assert.equal(pickListingsMarketplace({ preferred: "LOCAL_B2B", allowed: ETHIOPIA, counts: { AFRICA_B2B: 2, LOCAL_SHOP: 2 } }), "LOCAL_SHOP");
  });

  await t.test("no products anywhere: the usual tab", () => {
    assert.equal(pickListingsMarketplace({ preferred: "INTERNATIONAL_B2B", allowed: ABROAD, counts: {} }), "INTERNATIONAL_B2B");
  });

  await t.test("an explicit marketplace link always wins, if allowed", () => {
    assert.equal(pickListingsMarketplace({ explicit: "GLOBAL_MARKET", preferred: "LOCAL_B2B", allowed: ETHIOPIA, counts: { LOCAL_SHOP: 3 } }), "GLOBAL_MARKET");
    // Local marketplaces are not offered abroad, so the link is ignored there.
    assert.equal(pickListingsMarketplace({ explicit: "LOCAL_SHOP", preferred: "INTERNATIONAL_B2B", allowed: ABROAD, counts: { AFRICA_B2B: 1 } }), "AFRICA_B2B");
  });
});
