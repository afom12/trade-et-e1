import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSellerPackageCart,
  getCartItemPrice,
  getSellerCartTotals,
  getMarketplacePlan,
  mergeWithLivePackages,
  formatPackagePrice,
  formatPackageTitle,
  formatMarketplaceLabel,
  formatServiceLabel,
  formatTerm,
  getPackagesForMarket,
  REAL_MARKETPLACE_PLANS,
  REAL_ALL_ACCESS_PLAN,
  SELLER_PACKAGE_CATALOG_URL,
} from "../lib/seller-package-cart";

describe("seller package cart with real package data", () => {
  it("formats technical package codes as clear seller-facing labels", () => {
    assert.equal(formatServiceLabel("B2B_MATCHMAKING"), "B2B Matchmaking");
    assert.equal(formatServiceLabel("PRIORITY_RFQ_ALERTS"), "Priority RFQ Alerts");
    assert.equal(formatMarketplaceLabel("GLOBAL_MARKET"), "Global Market");
  });
  it("requests all five seller marketplaces, including Global Market", () => {
    const url = new URL(SELLER_PACKAGE_CATALOG_URL, "https://tradeethiopia.test");
    assert.deepEqual(url.searchParams.getAll("marketplace"), [
      "LOCAL_B2B",
      "LOCAL_SHOP",
      "AFRICA_B2B",
      "INTERNATIONAL_B2B",
      "GLOBAL_MARKET",
    ]);
  });
  it("adds one independently priced plan for every selected marketplace among the 4 supported markets", () => {
    const cart = buildSellerPackageCart(
      ["local_b2b", "international_b2b"],
      { local_b2b: "monthly", international_b2b: "six_months" },
      false,
    );

    assert.deepEqual(cart, [
      { marketId: "local_b2b", planId: "local-b2b-plan", billingPeriod: "monthly" },
      { marketId: "international_b2b", planId: "international-b2b-plan", billingPeriod: "six_months" },
    ]);
    assert.equal(getCartItemPrice(cart[0]), 1500);
    assert.equal(getCartItemPrice(cart[1]), 399);
    assert.deepEqual(getSellerCartTotals(cart), { ETB: 1500, USD: 399 });
  });

  it("supports all 4 active marketplaces with accurate real pricing", () => {
    assert.equal(REAL_MARKETPLACE_PLANS.length, 4);
    // 1) Local B2B
    const localB2b = getMarketplacePlan("local_b2b");
    assert.ok(localB2b);
    assert.equal(localB2b.name, "Local B2B");
    assert.equal(localB2b.currency, "ETB");
    assert.equal(localB2b.prices.monthly, 1500);
    assert.equal(localB2b.prices.six_months, 7500);
    assert.equal(localB2b.prices.yearly, 12000);

    // 2) African B2B = African Region
    const africa = getMarketplacePlan("africa_regional");
    assert.ok(africa);
    assert.equal(africa.name, "Africa B2B");
    assert.equal(africa.currency, "USD");
    assert.equal(africa.prices.monthly, 49);
    assert.equal(africa.prices.six_months, 249);
    assert.equal(africa.prices.yearly, 449);

    // 3) International B2B
    const intl = getMarketplacePlan("international_b2b");
    assert.ok(intl);
    assert.equal(intl.name, "International B2B");
    assert.equal(intl.currency, "USD");
    assert.equal(intl.prices.monthly, 79);
    assert.equal(intl.prices.six_months, 399);
    assert.equal(intl.prices.yearly, 699);

    // 4) Local B2C = Local Market
    const localMarket = getMarketplacePlan("local_market");
    assert.ok(localMarket);
    assert.equal(localMarket.name, "Local Shop (B2C)");
    assert.equal(localMarket.currency, "ETB");
    assert.equal(localMarket.prices.monthly, 2500);
    assert.equal(localMarket.prices.six_months, 12500);
    assert.equal(localMarket.prices.yearly, 20000);
  });

  it("loads admin-created Global Market packages from the live catalog", () => {
    const global = getPackagesForMarket("global_market", [{
      id: "global-plan-id",
      slug: "global-market-custom",
      name: "Global Export",
      description: "Worldwide package",
      price: "99",
      currency: "USD",
      termMonths: 1,
      marketplaces: ["GLOBAL_MARKET"],
      maxListings: 300,
      services: ["POST_PRODUCTS"],
      isActive: true,
    }]);
    assert.equal(global.length, 1);
    assert.deepEqual(global[0].marketplaces, ["GLOBAL_MARKET"]);
    assert.equal(global[0].price, 99);
  });

  it("replaces individual marketplace items with all access", () => {
    const cart = buildSellerPackageCart(["local_b2b"], {}, true, "yearly");
    assert.deepEqual(cart, [
      { marketId: "all_markets", planId: "premium-all-markets", billingPeriod: "yearly" },
    ]);
    assert.deepEqual(getSellerCartTotals(cart), { USD: 1099 });
    assert.equal(REAL_ALL_ACCESS_PLAN.currency, "USD");
  });

  it("merges live database package records seamlessly", () => {
    const liveApiPackages = [
      {
        id: "cuid-local-b2b-1m",
        slug: "local-b2b-1m",
        name: "Local B2B",
        price: "1600",
        currency: "ETB",
        termMonths: 1,
        marketplaces: ["LOCAL_B2B"],
      },
      {
        id: "cuid-all-access-1m",
        slug: "all-access-1m",
        name: "All Access",
        price: "135",
        currency: "USD",
        termMonths: 1,
        marketplaces: ["LOCAL_B2B", "LOCAL_SHOP", "AFRICA_B2B", "INTERNATIONAL_B2B"],
      },
    ];

    const { marketplacePlans, allAccessPlan } = mergeWithLivePackages(liveApiPackages);
    const b2bPlan = marketplacePlans.find((p) => p.marketId === "local_b2b");
    assert.ok(b2bPlan);
    assert.equal(b2bPlan.prices.monthly, 1600);
    assert.equal(b2bPlan.planIds?.monthly, "cuid-local-b2b-1m");
    assert.equal(allAccessPlan.prices.monthly, 135);
    assert.equal(allAccessPlan.planIds?.monthly, "cuid-all-access-1m");
  });

  it("formats prices cleanly with currency symbol", () => {
    assert.equal(formatPackagePrice(0, "ETB"), "Free");
    assert.equal(formatPackagePrice(1500, "ETB"), "ETB 1,500");
    assert.equal(formatPackagePrice(49, "USD"), "USD 49");
    assert.equal(formatPackagePrice(999.73, "ETB"), "ETB 999.73");
  });

  it("returns all created packages for a specific marketplace from live catalog", () => {
    const mockLiveCatalog = [
      {
        id: "free-plan-id",
        slug: "free",
        name: "Free",
        price: "0",
        currency: "ETB",
        termMonths: 0,
        marketplaces: ["LOCAL_B2B", "LOCAL_SHOP", "AFRICA_B2B", "INTERNATIONAL_B2B"],
      },
      {
        id: "shop-monthly-id",
        slug: "local-shop-1m",
        name: "Local Shop (B2C)",
        price: "2500",
        currency: "ETB",
        termMonths: 1,
        marketplaces: ["LOCAL_SHOP"],
        maxListings: 200,
      },
      {
        id: "shop-6m-id",
        slug: "local-shop-6m",
        name: "Local Shop (B2C)",
        price: "12500",
        currency: "ETB",
        termMonths: 6,
        marketplaces: ["LOCAL_SHOP"],
        maxListings: 200,
      },
      {
        id: "custom-test-test",
        slug: "t4",
        name: "test test",
        price: "999.73",
        currency: "ETB",
        termMonths: 1,
        marketplaces: ["LOCAL_SHOP"],
        maxListings: 50,
      },
      {
        id: "custom-testpackage",
        slug: "test08",
        name: "testpackage",
        price: "11111111",
        currency: "ETB",
        termMonths: 1,
        marketplaces: ["AFRICA_B2B", "INTERNATIONAL_B2B", "LOCAL_B2B", "LOCAL_SHOP"],
        maxListings: 50,
      },
      {
        id: "b2b-monthly-id",
        slug: "local-b2b-1m",
        name: "Local B2B",
        price: "1500",
        currency: "ETB",
        termMonths: 1,
        marketplaces: ["LOCAL_B2B"],
        maxListings: 50,
      },
      {
        id: "custom-ethio-b2b",
        slug: "local",
        name: "ethio",
        price: "66666",
        currency: "ETB",
        termMonths: 24,
        marketplaces: ["LOCAL_B2B"],
        maxListings: 50,
      },
      {
        id: "all-access-1m-id",
        slug: "all-access-1m",
        name: "All Access",
        price: "129",
        currency: "USD",
        termMonths: 1,
        marketplaces: ["LOCAL_B2B", "LOCAL_SHOP", "AFRICA_B2B", "INTERNATIONAL_B2B"],
      },
    ];

    // Local Shop packages
    const shopPackages = getPackagesForMarket("local_market", mockLiveCatalog);
    assert.equal(shopPackages.length, 4); // test test, Local Shop 1m, testpackage, Local Shop 6m
    assert.ok(shopPackages.some((p) => p.name === "test test" && p.price === 999.73));
    assert.ok(shopPackages.some((p) => p.name === "testpackage" && p.price === 11111111));
    assert.ok(shopPackages.some((p) => p.name === "Local Shop (B2C)" && p.price === 2500));
    assert.ok(shopPackages.some((p) => p.name === "Local Shop (B2C)" && p.price === 12500));
    // Must NOT include free or all-access
    assert.ok(!shopPackages.some((p) => p.slug === "free" || p.name === "Free"));
    assert.ok(!shopPackages.some((p) => p.slug.startsWith("all-access-")));

    // Local B2B packages
    const b2bPackages = getPackagesForMarket("local_b2b", mockLiveCatalog);
    assert.equal(b2bPackages.length, 3); // Local B2B 1m, testpackage, ethio
    assert.ok(b2bPackages.some((p) => p.name === "Local B2B" && p.price === 1500));
    assert.ok(b2bPackages.some((p) => p.name === "ethio" && p.price === 66666));
    assert.ok(b2bPackages.some((p) => p.name === "testpackage" && p.price === 11111111));
  });

  it("formats package titles and terms accurately", () => {
    assert.equal(formatPackageTitle({ name: "Local Shop (B2C)", termMonths: 1 }), "Monthly");
    assert.equal(formatPackageTitle({ name: "Local Shop (B2C)", termMonths: 6 }), "6 months");
    assert.equal(formatPackageTitle({ name: "Local Shop (B2C)", termMonths: 12 }), "Annual");
    assert.equal(formatPackageTitle({ name: "testpackage", termMonths: 1 }), "testpackage");
    assert.equal(formatPackageTitle({ name: "test test", termMonths: 1 }), "test test");
    assert.equal(formatPackageTitle({ name: "ethio", termMonths: 24 }), "ethio");

    assert.equal(formatTerm(1), "Monthly");
    assert.equal(formatTerm(6), "6 months");
    assert.equal(formatTerm(12), "Annual");
    assert.equal(formatTerm(24), "24 months");
  });
});
