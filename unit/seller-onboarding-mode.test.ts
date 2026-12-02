import assert from "node:assert/strict";
import test from "node:test";
import {
  onboardingBusinessTrack,
  parseOnboardingMarkets,
  resolveSellerOnboardingMode,
} from "../lib/seller-onboarding-mode";

test("groups Local Market and Local B2B into local onboarding", () => {
  assert.equal(resolveSellerOnboardingMode(["local_market"]), "local");
  assert.equal(resolveSellerOnboardingMode(["local_market", "local_b2b"]), "local");
  assert.equal(onboardingBusinessTrack("local"), "local_ecommerce");
});

test("groups Africa, International B2B and Global Market into global onboarding", () => {
  assert.equal(resolveSellerOnboardingMode(["africa_regional", "international_b2b", "global_market"]), "global");
  assert.equal(onboardingBusinessTrack("global"), "international_b2b");
});

test("combines local and global formats when selections span both groups", () => {
  const markets = parseOnboardingMarkets("local_b2b,global_market,unknown,local_b2b", "local_market");
  assert.deepEqual(markets, ["local_b2b", "global_market"]);
  assert.equal(resolveSellerOnboardingMode(markets), "combined");
  assert.equal(onboardingBusinessTrack("combined"), "global");
});
