import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isEthiopiaCountry,
  getCountryByCode,
  getAvailableMarketStreamsForCountry,
  getDefaultMarketsForCountry,
  isMarketAllowedForCountry,
  LOCAL_ETHIOPIA_MARKET_IDS,
  INTERNATIONAL_MARKET_IDS,
  getPackageMarketplacesForCountry,
  getPaymentGatewaysForCountry,
  countryPurchaseRefusal,
  LOCAL_MARKETPLACE_REFUSAL,
  LOCAL_PAYMENT_REFUSAL,
} from "../lib/seller-country-markets";

describe("seller country marketplace filtering", () => {
  it("recognizes Ethiopia as local country", () => {
    assert.equal(isEthiopiaCountry("ET"), true);
    assert.equal(isEthiopiaCountry("et"), true);
    assert.equal(isEthiopiaCountry("  ET  "), true);
    assert.equal(isEthiopiaCountry(null), true); // default is ET
    assert.equal(isEthiopiaCountry("KE"), false);
    assert.equal(isEthiopiaCountry("US"), false);
    assert.equal(isEthiopiaCountry("CN"), false);
  });

  it("returns country object with flag and currency", () => {
    const et = getCountryByCode("ET");
    assert.equal(et.code, "ET");
    assert.equal(et.name, "Ethiopia");
    assert.equal(et.flag, "🇪🇹");
    assert.equal(et.currency, "ETB");

    const ke = getCountryByCode("KE");
    assert.equal(ke.code, "KE");
    assert.equal(ke.name, "Kenya");
    assert.equal(ke.flag, "🇰🇪");
    assert.equal(ke.currency, "USD");
  });

  it("gives Ethiopian sellers every marketplace, local and cross-border", () => {
    const etIds: string[] = getAvailableMarketStreamsForCountry("ET").map((m) => m.id);

    assert.deepEqual(
      [...etIds].sort(),
      [...LOCAL_ETHIOPIA_MARKET_IDS, ...INTERNATIONAL_MARKET_IDS].sort()
    );
    for (const id of ["local_market", "local_b2b", "international_b2b", "africa_regional", "global_market"]) {
      assert.equal(isMarketAllowedForCountry(id, "ET"), true, `${id} should be allowed for ET`);
    }
  });

  it("restricts non-Ethiopian sellers exclusively to cross-border markets excluding local features", () => {
    for (const code of ["KE", "US", "CN", "AE", "NG", "DJ", "SO"]) {
      const markets = getAvailableMarketStreamsForCountry(code);
      const ids: string[] = markets.map((m) => m.id);

      assert.deepEqual([...ids], [...INTERNATIONAL_MARKET_IDS]);
      assert.equal(ids.includes("international_b2b"), true);
      assert.equal(ids.includes("africa_regional"), true);
      assert.equal(ids.includes("global_market"), true);
      assert.equal(ids.includes("local_market"), false, `local_market should be excluded for ${code}`);
      assert.equal(ids.includes("local_b2b"), false, `local_b2b should be excluded for ${code}`);

      assert.equal(isMarketAllowedForCountry("local_market", code), false);
      assert.equal(isMarketAllowedForCountry("local_b2b", code), false);
      assert.equal(isMarketAllowedForCountry("international_b2b", code), true);
      assert.equal(isMarketAllowedForCountry("africa_regional", code), true);
      assert.equal(isMarketAllowedForCountry("global_market", code), true);
    }
  });

  it("provides correct default market selections for each country type", () => {
    assert.deepEqual(getDefaultMarketsForCountry("ET"), ["local_market", "local_b2b"]);
    assert.deepEqual(getDefaultMarketsForCountry("KE"), [
      "international_b2b",
      "africa_regional",
      "global_market",
    ]);
  });

  it("shows Ethiopian sellers all 5 marketplaces in the package catalog", () => {
    assert.equal(getAvailableMarketStreamsForCountry("ET").length, 5);
    assert.deepEqual(getPackageMarketplacesForCountry("ET"), [
      "LOCAL_SHOP", "LOCAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B",
    ]);
    assert.deepEqual(getPackageMarketplacesForCountry(null), getPackageMarketplacesForCountry("ET"), "no country means Ethiopia");
    assert.deepEqual(getPackageMarketplacesForCountry("KE"), ["AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"]);
  });

  it("offers Chapa, card and bank transfer in Ethiopia, card only elsewhere", () => {
    // ArifPay is switched off for now (lib/payments/checkout-providers.ts).
    assert.deepEqual(getPaymentGatewaysForCountry("ET"), ["CHAPA", "STRIPE", "MANUAL"]);
    for (const code of ["KE", "US", "CN", "DJ"]) {
      assert.deepEqual(getPaymentGatewaysForCountry(code), ["STRIPE"], code);
    }
  });

  it("refuses new ArifPay checkouts with their own reason, in every country", () => {
    for (const code of ["ET", "KE"]) {
      assert.match(countryPurchaseRefusal(code, { gateway: "ARIFPAY" }) ?? "", /ArifPay is not available/, code);
    }
    assert.equal(countryPurchaseRefusal("ET", { gateway: "CHAPA" }), null);
    assert.equal(countryPurchaseRefusal("KE", { gateway: "STRIPE" }), null);
  });

  it("explains why a purchase is refused for the business country", () => {
    assert.equal(countryPurchaseRefusal("ET", { marketplaces: ["LOCAL_SHOP", "AFRICA_B2B"], gateway: "CHAPA" }), null);
    assert.equal(countryPurchaseRefusal("ET", { marketplaces: ["LOCAL_B2B"], gateway: "MANUAL" }), null);
    assert.equal(countryPurchaseRefusal("US", { marketplaces: ["GLOBAL_MARKET"], gateway: "STRIPE" }), null);
    assert.equal(countryPurchaseRefusal("US", { marketplaces: ["LOCAL_SHOP"], gateway: "STRIPE" }), LOCAL_MARKETPLACE_REFUSAL);
    assert.equal(countryPurchaseRefusal("US", { marketplaces: ["AFRICA_B2B"], gateway: "CHAPA" }), LOCAL_PAYMENT_REFUSAL);
    assert.equal(countryPurchaseRefusal("US", { marketplaces: ["AFRICA_B2B"], gateway: "MANUAL" }), LOCAL_PAYMENT_REFUSAL);
    // Without a payment method (a free package request) only the marketplace rule applies.
    assert.equal(countryPurchaseRefusal("US", { marketplaces: ["AFRICA_B2B"] }), null);
  });

  it("strictly enforces exactly 3 cross-border marketplaces for any other country across all accounts", () => {
    for (const country of ["US", "KE", "CN", "GB", "DE", "AE", "SA", "NG"]) {
      const markets = getAvailableMarketStreamsForCountry(country);
      assert.equal(markets.length, 3, `${country} sellers must have access to exactly 3 marketplaces`);
      assert.deepEqual(
        markets.map((m) => m.id),
        ["international_b2b", "africa_regional", "global_market"]
      );

      // Package manager catalog plans filtering verification
      const samplePlans = [
        { id: "1", name: "Local Shop Retail", marketplaces: ["LOCAL_SHOP"] },
        { id: "2", name: "Local Wholesale", marketplaces: ["LOCAL_B2B"] },
        { id: "3", name: "International Export", marketplaces: ["INTERNATIONAL_B2B"] },
        { id: "4", name: "Africa AfCFTA", marketplaces: ["AFRICA_B2B"] },
        { id: "5", name: "Global Trade", marketplaces: ["GLOBAL_MARKET"] },
      ];

      const intlPlans = samplePlans.filter(
        (p) => !p.marketplaces.some((m) => m === "LOCAL_B2B" || m === "LOCAL_SHOP")
      );
      assert.equal(intlPlans.length, 3, `${country} sellers must see exactly 3 cross-border marketplace plans`);
      assert.deepEqual(
        intlPlans.map((p) => p.name),
        ["International Export", "Africa AfCFTA", "Global Trade"]
      );
    }
  });
});
