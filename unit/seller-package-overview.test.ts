import test from "node:test";
import assert from "node:assert/strict";
import {
  EXPIRED_PACKAGES_SHOWN,
  SELLER_MARKETPLACES,
  buildMarketplaceOverviews,
  marketplaceFromTab,
  orderSellerPackages,
  type PackageRow,
} from "../lib/seller-package-display";

const NOW = new Date(Date.UTC(2026, 9, 13, 12));
const day = (n: number) => new Date(NOW.getTime() + n * 24 * 60 * 60 * 1000);
const row = (id: string, status: PackageRow["status"], endsAt: Date | null, marketplaces = ["INTERNATIONAL_B2B"]): PackageRow =>
  ({ id, name: id, status, maxListings: 10, endsAt, marketplaces });

test("orders active packages first (latest end first), then pending, then most recently expired", () => {
  const ordered = orderSellerPackages(
    [
      row("expired-old", "EXPIRED", day(-40)),
      row("pending", "PENDING", null),
      row("active-soon", "ACTIVE", day(5)),
      row("expired-recent", "EXPIRED", day(-2)),
      row("active-later", "ACTIVE", day(30)),
    ],
    NOW,
  );
  assert.deepEqual(ordered.map((pkg) => pkg.id), ["active-later", "active-soon", "pending", "expired-recent", "expired-old"]);
});

test("gives active packages days left and an ISO end, expired packages only their end date", () => {
  const [active, pending, expired] = orderSellerPackages(
    [row("active", "ACTIVE", day(5)), row("pending", "PENDING", null), row("expired", "EXPIRED", day(-2))],
    NOW,
  );
  assert.equal(active.daysLeft, 5);
  assert.equal(active.endsAt, day(5).toISOString());
  assert.equal(active.endsOn, day(5).toLocaleDateString("en-US", { dateStyle: "medium" }));
  assert.deepEqual([pending.endsOn, pending.daysLeft, pending.endsAt], [null, null, null]);
  assert.equal(expired.endsOn, day(-2).toLocaleDateString("en-US", { dateStyle: "medium" }));
  assert.deepEqual([expired.daysLeft, expired.endsAt], [null, null]);
});

test("shows only the most recent expired packages", () => {
  const expired = Array.from({ length: EXPIRED_PACKAGES_SHOWN + 2 }, (_, i) => row(`expired-${i}`, "EXPIRED", day(-i - 1)));
  const ordered = orderSellerPackages([row("active", "ACTIVE", day(10)), ...expired], NOW);
  assert.equal(ordered.length, 1 + EXPIRED_PACKAGES_SHOWN);
  assert.deepEqual(ordered.slice(1).map((pkg) => pkg.id), ["expired-0", "expired-1", "expired-2"]);
});

const locked = { canPost: false, used: 0, maxListings: 0, expiresAt: null };
const open = (maxListings: number, used: number, expiresAt: Date | null) => ({ canPost: true, used, maxListings, expiresAt });

test("each marketplace shows only its own allowance and posts", () => {
  const overviews = buildMarketplaceOverviews(
    [
      row("intl", "ACTIVE", day(30), ["INTERNATIONAL_B2B"]),
      row("africa", "ACTIVE", day(10), ["AFRICA_B2B"]),
      row("global-pending", "PENDING", null, ["GLOBAL_MARKET"]),
      row("local", "ACTIVE", day(20), ["LOCAL_B2B", "LOCAL_SHOP"]),
    ],
    {
      INTERNATIONAL_B2B: open(300, 2, day(30)),
      AFRICA_B2B: open(3, 1, day(10)),
      GLOBAL_MARKET: locked,
      LOCAL_B2B: open(10, 1, day(20)),
      LOCAL_SHOP: open(10, 4, day(20)),
    },
    NOW,
  );
  assert.deepEqual(overviews.map((o) => o.marketplace), [...SELLER_MARKETPLACES]);
  const by = Object.fromEntries(overviews.map((o) => [o.marketplace, o]));

  // Africa's three 1-post packages give 3 posts, not International's 300.
  assert.deepEqual([by.INTERNATIONAL_B2B.canPost, by.INTERNATIONAL_B2B.remaining, by.INTERNATIONAL_B2B.daysLeft], [true, 298, 30]);
  assert.deepEqual([by.AFRICA_B2B.canPost, by.AFRICA_B2B.maxListings, by.AFRICA_B2B.remaining, by.AFRICA_B2B.daysLeft], [true, 3, 2, 10]);
  assert.deepEqual(by.AFRICA_B2B.packages.map((p) => p.id), ["africa"]);
  // A pending package does not unlock posting.
  assert.deepEqual([by.GLOBAL_MARKET.canPost, by.GLOBAL_MARKET.remaining, by.GLOBAL_MARKET.packages[0].status], [false, 0, "PENDING"]);
  // A package covering two marketplaces is listed under both; each keeps its own count.
  assert.deepEqual([by.LOCAL_B2B.remaining, by.LOCAL_SHOP.remaining], [9, 6]);
  assert.deepEqual(by.LOCAL_SHOP.packages.map((p) => p.id), ["local"]);
});

test("a locked marketplace shows no allowance even with posts left over", () => {
  const [international] = buildMarketplaceOverviews(
    [row("old", "EXPIRED", day(-3))],
    { INTERNATIONAL_B2B: { ...locked, used: 5 }, AFRICA_B2B: locked, GLOBAL_MARKET: locked, LOCAL_B2B: locked, LOCAL_SHOP: locked },
    NOW,
  );
  assert.deepEqual(
    [international.canPost, international.used, international.maxListings, international.remaining, international.expiresOn],
    [false, 5, 0, 0, null],
  );
});

test("a full marketplace keeps posting unlocked with 0 posts left", () => {
  const overviews = buildMarketplaceOverviews(
    [],
    { INTERNATIONAL_B2B: open(2, 2, null), AFRICA_B2B: locked, GLOBAL_MARKET: locked, LOCAL_B2B: locked, LOCAL_SHOP: locked },
    NOW,
  );
  assert.deepEqual([overviews[0].canPost, overviews[0].remaining, overviews[0].expiresOn], [true, 0, null]);
});

test("maps ?tab= values to marketplaces, keeping the legacy Local B2B values", () => {
  assert.equal(marketplaceFromTab("international"), "INTERNATIONAL_B2B");
  assert.equal(marketplaceFromTab("africa"), "AFRICA_B2B");
  assert.equal(marketplaceFromTab("global"), "GLOBAL_MARKET");
  assert.equal(marketplaceFromTab("local"), "LOCAL_B2B");
  assert.equal(marketplaceFromTab("wholesale"), "LOCAL_B2B");
  assert.equal(marketplaceFromTab("retail"), "LOCAL_SHOP");
  assert.equal(marketplaceFromTab(undefined), null);
  assert.equal(marketplaceFromTab("other"), null);
});
