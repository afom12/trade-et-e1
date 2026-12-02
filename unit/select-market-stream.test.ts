import test from "node:test";
import assert from "node:assert/strict";
import {
  SELLER_MARKET_STREAMS,
  resolveMarketStreamFromPathname,
  resolveMarketStreamDestination,
  resolveClearingSummary,
  resolveSellerModeDashboard,
} from "../lib/seller-market-streams";

test("resolves the contextual seller marketplace from the current page", () => {
  assert.equal(resolveMarketStreamFromPathname("/marketplace/local/products"), "local_market");
  assert.equal(resolveMarketStreamFromPathname("/marketplace/local/wholesale/products"), "local_b2b");
  assert.equal(resolveMarketStreamFromPathname("/marketplace/b2b/products"), "international_b2b");
  assert.equal(resolveMarketStreamFromPathname("/marketplace/africa/products"), "africa_regional");
  assert.equal(resolveMarketStreamFromPathname("/global/products"), "global_market");
  assert.equal(resolveMarketStreamFromPathname("/consultancy"), null);
});

test("seller market streams definition contains all 5 marketplace options", () => {
  assert.equal(SELLER_MARKET_STREAMS.length, 5);

  const ids = SELLER_MARKET_STREAMS.map((s) => s.id);
  assert.deepEqual(ids, [
    "local_market",
    "international_b2b",
    "local_b2b",
    "africa_regional",
    "global_market",
  ]);

  const localMarket = SELLER_MARKET_STREAMS.find((s) => s.id === "local_market");
  assert.ok(localMarket);
  assert.equal(localMarket.title, "Local Market");
  assert.equal(localMarket.badge, "Retail • ETB");
  assert.equal(localMarket.subtitle, "Instant Telebirr & CBE");
  assert.equal(localMarket.clearingNote, "Local ETB Commercial Clearing");
});

test("resolveMarketStreamDestination produces correct URL for single selection", () => {
  const localUrl = resolveMarketStreamDestination(["local_market"]);
  assert.match(localUrl, /^\/onboarding\/local-ecommerce/);

  const b2bUrl = resolveMarketStreamDestination(["international_b2b"]);
  assert.match(b2bUrl, /^\/onboarding\/international-b2b/);

  const localB2BUrl = resolveMarketStreamDestination(["local_b2b"]);
  assert.match(localB2BUrl, /^\/onboarding\/local-b2b/);
});

test("resolveMarketStreamDestination appends streams query when multiple marketplaces are selected", () => {
  const multiUrl = resolveMarketStreamDestination(["local_market", "international_b2b", "africa_regional"]);
  assert.match(multiUrl, /^\/onboarding\/local-ecommerce/);
  assert.match(multiUrl, /streams=local_market%2Cinternational_b2b%2Cafrica_regional/);
});

test("resolveClearingSummary returns the clearing label for the active stream", () => {
  assert.equal(
    resolveClearingSummary(["local_market"]),
    "Local ETB Commercial Clearing"
  );
  assert.equal(
    resolveClearingSummary(["international_b2b"]),
    "Customs & Port Djibouti Escrow Support"
  );
  assert.equal(
    resolveClearingSummary(["africa_regional"]),
    "AfCFTA Rules of Origin Verification"
  );
});

test("resolveSellerModeDashboard opens the seller dashboard on the chosen track", () => {
  assert.equal(resolveSellerModeDashboard("international_b2b"), "/mydashboard/seller?tab=international");
  assert.equal(resolveSellerModeDashboard("local_b2b"), "/mydashboard/seller?tab=local");
  assert.equal(resolveSellerModeDashboard("local_market"), "/mydashboard/seller?tab=local");
  assert.equal(resolveSellerModeDashboard("africa_regional"), "/mydashboard/seller?tab=international");
  assert.equal(resolveSellerModeDashboard(undefined), "/mydashboard/seller?tab=international");
});
