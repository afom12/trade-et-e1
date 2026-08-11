import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deriveCompanyProfileDefaults } from "../lib/company-profile-defaults";

describe("company profile defaults", () => {
  it("builds factual fallback copy from stored company and approved-listing data", () => {
    assert.deepEqual(
      deriveCompanyProfileDefaults({
        displayName: "Abebe Coffee",
        businessTrack: "international_b2b",
        city: "Addis Ababa",
        region: null,
        countryCode: "ET",
        status: "VERIFIED",
        productsCount: 3,
      }),
      {
        tagline: "Verified international B2B supplier in Addis Ababa, ET",
        description:
          "Abebe Coffee is listed on TradeEthiopia as an international B2B supplier based in Addis Ababa, ET. Browse 3 approved listings on its TradeEthiopia profile.",
      }
    );
  });
});
