import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  b2bPostMarketplace,
  isB2bPostMarketplace,
  marketplaceAllowance,
  postingAccess,
  postingBlock,
  type AllowanceSubscription,
} from "@/lib/marketplace-allowance";

const NOW = Date.UTC(2026, 9, 14);
const sub = (marketplaces: string[], maxListings: number, endDays: number | null, services = ["POST_PRODUCTS"]): AllowanceSubscription => ({
  marketplaces,
  services,
  maxListings,
  endDate: endDays === null ? null : new Date(NOW + endDays * 86400000),
  startDate: new Date(NOW - 86400000),
});

describe("per-marketplace post allowance (Package Manager rule)", () => {
  it("a 2-post monthly plan gives exactly 2 posts on its marketplace", () => {
    const allowance = marketplaceAllowance([sub(["LOCAL_B2B"], 2, 30)], "LOCAL_B2B");
    assert.deepEqual([allowance.hasPackage, allowance.maxListings], [true, 2]);
    const access = postingAccess(allowance, 2);
    assert.deepEqual([access.canPost, access.remaining], [true, 0]);
    assert.equal(postingBlock("LOCAL_B2B", access)?.code, "LISTING_LIMIT_REACHED");
  });

  it("packages for other marketplaces never add to an allowance", () => {
    const subs = [sub(["INTERNATIONAL_B2B"], 300, 31), sub(["AFRICA_B2B"], 1, 31), sub(["AFRICA_B2B"], 1, 31), sub(["AFRICA_B2B"], 1, 31)];
    assert.equal(marketplaceAllowance(subs, "INTERNATIONAL_B2B").maxListings, 300);
    assert.equal(marketplaceAllowance(subs, "AFRICA_B2B").maxListings, 3);
    assert.equal(marketplaceAllowance(subs, "GLOBAL_MARKET").hasPackage, false);
  });

  it("packages covering the same marketplace stack, and bundles count on each marketplace they cover", () => {
    const subs = [sub(["GLOBAL_MARKET"], 2, 10), sub(["AFRICA_B2B", "GLOBAL_MARKET"], 5, 20)];
    const global = marketplaceAllowance(subs, "GLOBAL_MARKET");
    assert.equal(global.maxListings, 7);
    assert.equal(global.expiresAt?.getTime(), NOW + 20 * 86400000);
    assert.equal(marketplaceAllowance(subs, "AFRICA_B2B").maxListings, 5);
  });

  it("ignores packages without product posting; an open-ended package means no expiry", () => {
    assert.equal(marketplaceAllowance([sub(["LOCAL_SHOP"], 50, 30, ["SHOP_PROFILE"])], "LOCAL_SHOP").hasPackage, false);
    assert.equal(marketplaceAllowance([sub(["LOCAL_SHOP"], 5, 30), sub(["LOCAL_SHOP"], 5, null)], "LOCAL_SHOP").expiresAt, null);
  });

  it("no package blocks posting with a package-required message", () => {
    const access = postingAccess(marketplaceAllowance([], "AFRICA_B2B"), 0);
    assert.deepEqual([access.canPost, access.maxListings, access.remaining], [false, 0, 0]);
    assert.equal(postingBlock("AFRICA_B2B", access)?.code, "PACKAGE_REQUIRED");
    assert.equal(postingBlock("AFRICA_B2B", postingAccess(marketplaceAllowance([sub(["AFRICA_B2B"], 1, 5)], "AFRICA_B2B"), 0)), null);
  });

  it("the package term starts at the earliest live covering package", () => {
    const early = { ...sub(["LOCAL_B2B"], 2, 30), startDate: new Date(NOW - 10 * 86400000) };
    const later = { ...sub(["LOCAL_B2B"], 3, 60), startDate: new Date(NOW - 2 * 86400000) };
    const allowance = marketplaceAllowance([later, early, sub(["AFRICA_B2B"], 9, 5)], "LOCAL_B2B");
    assert.deepEqual([allowance.maxListings, allowance.termStart?.getTime()], [5, NOW - 10 * 86400000]);
    assert.equal(marketplaceAllowance([], "LOCAL_B2B").termStart, null);
  });

  it("used slots are spent: 2 posts made then deleted still block a third on a 2-post plan", () => {
    // used = slots recorded this term (deleted posts included), not live posts.
    const access = postingAccess(marketplaceAllowance([sub(["LOCAL_SHOP"], 2, 30)], "LOCAL_SHOP"), 2);
    assert.equal(access.remaining, 0);
    const blocked = postingBlock("LOCAL_SHOP", access);
    assert.equal(blocked?.code, "LISTING_LIMIT_REACHED");
    assert.match(blocked?.message ?? "", /doesn.t give posts back/);
  });

  it("attributes legacy posts without a marketplace to International B2B", () => {
    assert.equal(b2bPostMarketplace({ marketplaces: [] }), "INTERNATIONAL_B2B");
    assert.equal(b2bPostMarketplace({ marketplaces: ["GLOBAL_MARKET"] }), "GLOBAL_MARKET");
    assert.equal(isB2bPostMarketplace("AFRICA_B2B"), true);
    assert.equal(isB2bPostMarketplace("LOCAL_B2B"), false);
  });
});
