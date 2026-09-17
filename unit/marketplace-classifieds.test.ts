import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MARKETPLACE_CATEGORIES,
  ETHIOPIA_REGIONS,
  CLASSIFIED_CONDITIONS,
  isListingStatus,
} from "../lib/listing-options";
import { parsePriceAmount } from "../lib/parse-price-amount";

describe("marketplace classified options and categories", () => {
  it("includes all core consumer categories with subcategories", () => {
    assert.ok(MARKETPLACE_CATEGORIES.length >= 10);

    const vehicles = MARKETPLACE_CATEGORIES.find((c) => c.id === "vehicles");
    assert.ok(vehicles);
    assert.equal(vehicles.name, "Vehicles");
    assert.ok(vehicles.subcategories.includes("Cars & SUVs"));

    const phones = MARKETPLACE_CATEGORIES.find((c) => c.id === "phones-tablets");
    assert.ok(phones);
    assert.ok(phones.subcategories.includes("Smartphones"));

    const property = MARKETPLACE_CATEGORIES.find((c) => c.id === "property");
    assert.ok(property);
    assert.ok(property.subcategories.includes("Houses & Apartments for Rent"));
  });

  it("includes Ethiopian regions and major subcities", () => {
    assert.ok(ETHIOPIA_REGIONS.length >= 10);

    const addis = ETHIOPIA_REGIONS.find((r) => r.name === "Addis Ababa");
    assert.ok(addis);
    assert.ok(addis.districts.includes("Bole"));
    assert.ok(addis.districts.includes("Kirkos"));

    const oromia = ETHIOPIA_REGIONS.find((r) => r.name === "Oromia");
    assert.ok(oromia);
    assert.ok(oromia.districts.includes("Adama (Nazret)"));
  });

  it("validates classified condition options", () => {
    assert.ok(CLASSIFIED_CONDITIONS.includes("Brand New"));
    assert.ok(CLASSIFIED_CONDITIONS.includes("Used (Good)"));
    assert.ok(CLASSIFIED_CONDITIONS.includes("Refurbished"));
  });

  it("parses Ethiopian classified prices correctly", () => {
    assert.equal(parsePriceAmount("85,000 ETB"), 85000);
    assert.equal(parsePriceAmount("1,250.50 ETB (Negotiable)"), 1250.5);
    assert.equal(parsePriceAmount("ETB 500"), 500);
    assert.equal(parsePriceAmount("Price on Request"), null);
    assert.equal(parsePriceAmount(""), null);
    assert.equal(parsePriceAmount(null), null);
  });

  it("validates listing statuses", () => {
    assert.equal(isListingStatus("APPROVED"), true);
    assert.equal(isListingStatus("PENDING"), true);
    assert.equal(isListingStatus("ARCHIVED"), true);
    assert.equal(isListingStatus("INVALID_STATUS"), false);
  });
});
