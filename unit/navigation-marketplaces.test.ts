import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  platformMarketplaces,
  sisterEcosystemLinks,
  getFilteredMarketplaces,
} from "../lib/navigation-marketplaces";

describe("standardized platform marketplaces configuration", () => {
  it("defines the 6 primary platform marketplaces with icons and valid routes", () => {
    assert.equal(platformMarketplaces.length, 6);
    const keys = platformMarketplaces.map((m) => m.key);
    assert.deepEqual(keys, ["local", "local_b2b", "africa", "global", "b2b", "consultancy"]);

    for (const market of platformMarketplaces) {
      assert.ok(market.label, `Marketplace ${market.key} missing label`);
      assert.ok(market.href.startsWith("/"), `Marketplace ${market.key} href must be an internal route`);
      assert.ok(market.icon, `Marketplace ${market.key} missing icon`);
      assert.equal(typeof market.matches, "function", `Marketplace ${market.key} missing matches function`);
    }
  });

  it("defines external sister ecosystem links", () => {
    assert.ok(sisterEcosystemLinks.length >= 6);
    for (const link of sisterEcosystemLinks) {
      assert.ok(link.label);
      assert.ok(link.href.startsWith("http"));
      assert.equal(link.external, true);
    }
  });
});

describe("slide bar active page exclusion behavior", () => {
  it("keeps all 6 marketplaces visible when on the home page", () => {
    const list = getFilteredMarketplaces("/");
    assert.equal(list.length, 6);
    assert.equal(list.some((m) => m.key === "local"), true);
    assert.equal(list.some((m) => m.key === "local_b2b"), true);
  });

  it("excludes Local Market when navigating to local retail marketplace", () => {
    const list = getFilteredMarketplaces("/marketplace/local/products");
    assert.equal(list.length, 5);
    assert.equal(list.some((m) => m.key === "local"), false);
    // Local B2B must still be visible to allow wholesale switching
    assert.equal(list.some((m) => m.key === "local_b2b"), true);
  });

  it("excludes Local B2B when navigating to local wholesale marketplace", () => {
    const list = getFilteredMarketplaces("/marketplace/local/wholesale/products");
    assert.equal(list.length, 5);
    assert.equal(list.some((m) => m.key === "local_b2b"), false);
    // Local Market retail must still be visible to switch back to retail
    assert.equal(list.some((m) => m.key === "local"), true);
  });

  it("excludes African Market when navigating to African marketplace", () => {
    const list = getFilteredMarketplaces("/marketplace/africa/products");
    assert.equal(list.length, 5);
    assert.equal(list.some((m) => m.key === "africa"), false);
    assert.equal(list.some((m) => m.key === "global"), true);
  });

  it("excludes Global Market when navigating to Global marketplace", () => {
    const list = getFilteredMarketplaces("/global/products");
    assert.equal(list.length, 5);
    assert.equal(list.some((m) => m.key === "global"), false);
    assert.equal(list.some((m) => m.key === "b2b"), true);
  });

  it("excludes International B2B when navigating to B2B marketplace", () => {
    const listProducts = getFilteredMarketplaces("/marketplace/b2b/products");
    assert.equal(listProducts.length, 5);
    assert.equal(listProducts.some((m) => m.key === "b2b"), false);

    const listRoot = getFilteredMarketplaces("/b2b");
    assert.equal(listRoot.length, 5);
    assert.equal(listRoot.some((m) => m.key === "b2b"), false);
  });

  it("excludes Consultancy when navigating to Consultancy page", () => {
    const list = getFilteredMarketplaces("/consultancy");
    assert.equal(list.length, 5);
    assert.equal(list.some((m) => m.key === "consultancy"), false);
  });
});
