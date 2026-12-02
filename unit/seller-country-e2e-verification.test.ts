import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isEthiopiaCountry,
  getAvailableMarketStreamsForCountry,
  getPackageMarketplacesForCountry,
  getPaymentGatewaysForCountry,
  isMarketAllowedForCountry,
  countryPurchaseRefusal,
  SELLER_COUNTRIES,
} from "../lib/seller-country-markets";
import {
  resolveSellerOnboardingMode,
  onboardingBusinessTrack,
  type SellerMarketId,
} from "../lib/seller-onboarding-mode";
import { companyOnboardingInputSchema } from "../lib/validation/company-onboarding";
import { marketplaces } from "../lib/new-pkgcontroller/policy";

const ALL_STREAMS = ["local_market", "local_b2b", "international_b2b", "africa_regional", "global_market"];

describe("E2E Process Verification: Seller Country Marketplace Separation", () => {
  it("Phase 1: Registration & Country Selection - Default & All 24 Countries", () => {
    // Default fallback (when countryCode is undefined or null) is Ethiopia.
    assert.equal(isEthiopiaCountry(undefined), true);
    assert.equal(isEthiopiaCountry(null), true);
    assert.equal(isEthiopiaCountry("et"), true);

    // Ethiopia: every marketplace.
    assert.deepEqual(getAvailableMarketStreamsForCountry("ET").map((s) => s.id).sort(), [...ALL_STREAMS].sort());

    // Every other country: exactly the 3 cross-border marketplaces.
    const nonEtCountries = SELLER_COUNTRIES.filter((c) => c.code !== "ET");
    assert.equal(nonEtCountries.length, 23);
    for (const country of nonEtCountries) {
      assert.deepEqual(
        getAvailableMarketStreamsForCountry(country.code).map((s) => s.id),
        ["international_b2b", "africa_regional", "global_market"],
        country.code,
      );
      assert.equal(isMarketAllowedForCountry("local_market", country.code), false);
      assert.equal(isMarketAllowedForCountry("local_b2b", country.code), false);
    }
  });

  it("Phase 2: Onboarding Mode & Track Resolution", () => {
    assert.equal(onboardingBusinessTrack(resolveSellerOnboardingMode(["local_market", "local_b2b"])), "local_ecommerce");
    assert.equal(onboardingBusinessTrack(resolveSellerOnboardingMode(["international_b2b", "global_market"])), "international_b2b");
    // An Ethiopian seller may combine local and cross-border marketplaces.
    assert.equal(resolveSellerOnboardingMode(["local_market", "global_market"]), "combined");
  });

  it("Phase 3: Business Registration Form Schema Validation", () => {
    const base = {
      legalName: "Example Trading PLC",
      displayName: "Example Trading",
      tinNumber: "0012345678",
      city: "Addis Ababa",
      phone: "+251911223344",
      email: "contact@example.et",
      submitForVerification: true,
      applyTrustBadge: false,
    };
    const local = { businessTrack: "local_ecommerce" as const, onboardingMode: "local" as const, selectedMarkets: ["local_market", "local_b2b"] as SellerMarketId[] };
    const combined = { businessTrack: "global" as const, onboardingMode: "combined" as const, selectedMarkets: ["local_b2b", "global_market"] as SellerMarketId[] };
    const global = { businessTrack: "international_b2b" as const, onboardingMode: "global" as const, selectedMarkets: ["international_b2b", "africa_regional", "global_market"] as SellerMarketId[] };

    assert.equal(companyOnboardingInputSchema.safeParse({ ...base, ...local, countryCode: "ET" }).success, true);
    assert.equal(companyOnboardingInputSchema.safeParse({ ...base, ...combined, countryCode: "ET" }).success, true);
    assert.equal(companyOnboardingInputSchema.safeParse({ ...base, ...global, countryCode: "KE" }).success, true);

    // A business outside Ethiopia cannot register for a local marketplace.
    for (const markets of [local, combined]) {
      const result = companyOnboardingInputSchema.safeParse({ ...base, ...markets, countryCode: "KE" });
      assert.equal(result.success, false);
      assert.match(result.error!.issues[0].message, /only available to businesses registered in Ethiopia/);
    }
  });

  it("Phase 4: Package catalog, dashboard and payment methods follow the business country", () => {
    assert.deepEqual([...getPackageMarketplacesForCountry("ET")].sort(), [...marketplaces].sort());
    assert.deepEqual(getPaymentGatewaysForCountry("ET"), ["CHAPA", "STRIPE", "MANUAL"]);

    for (const code of ["US", "KE", "CN", "AE"]) {
      assert.deepEqual(getPackageMarketplacesForCountry(code), ["AFRICA_B2B", "GLOBAL_MARKET", "INTERNATIONAL_B2B"]);
      assert.deepEqual(getPaymentGatewaysForCountry(code), ["STRIPE"]);
      assert.notEqual(countryPurchaseRefusal(code, { marketplaces: ["LOCAL_B2B"], gateway: "STRIPE" }), null);
      assert.notEqual(countryPurchaseRefusal(code, { marketplaces: ["GLOBAL_MARKET"], gateway: "CHAPA" }), null);
      assert.equal(countryPurchaseRefusal(code, { marketplaces: ["GLOBAL_MARKET"], gateway: "STRIPE" }), null);
    }
  });
});
