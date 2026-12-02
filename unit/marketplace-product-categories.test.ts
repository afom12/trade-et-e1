import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveInternationalB2BCategory,
  resolveInternationalB2BListingCategory,
  resolveLocalB2BCategory,
} from "../lib/marketplace-product-categories";

test("classifies international B2B products into the public marketplace taxonomy", () => {
  assert.equal(resolveInternationalB2BCategory({ productName: "Sidama coffee" }), "Agriculture & Food");
  assert.equal(resolveInternationalB2BCategory({ productName: "Industrial bucket elevator" }), "Machinery & Equipment");
  assert.equal(resolveInternationalB2BCategory({ productName: "Cotton garments" }), "Textile & Apparel");
  assert.equal(resolveInternationalB2BCategory({ productName: "Solar battery system" }), "Electronics & Technology");
  assert.equal(resolveInternationalB2BCategory({ productName: "Pumpkin seeds" }), "Agriculture & Food");
  assert.equal(resolveInternationalB2BCategory({ productName: "Engine oil lubricant" }), "Automotive & Transport");
});

test("classifies the full B2B directory into detailed supplier categories", () => {
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Sidama coffee" }), "Coffee");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "White pea bean" }), "Pulses & Legumes");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Hass avocado" }), "Flowers & Horticulture");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Broken rice" }), "Cereals & Grains");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Small smart digital coffee roasting machine" }), "Machinery & Equipment");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Flour screw conveyor" }), "Machinery & Equipment");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Air compressor" }), "Machinery & Equipment");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Medical tools and equipment" }), "Other");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Engine oil" }), "Energy & Power");
  assert.equal(
    resolveInternationalB2BListingCategory({ productName: "Temporary storage silo", categoryId: 10 }),
    "Machinery & Equipment",
  );
  assert.equal(
    resolveInternationalB2BListingCategory({ productName: "Control cabinet", categoryId: 10 }),
    "Machinery & Equipment",
  );
  assert.equal(
    resolveInternationalB2BListingCategory({ productName: "Sunflower oil", categoryId: 10 }),
    "Oilseeds (Sesame, Niger, Linseed)",
  );
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Enjera", categoryId: 10 }), "Food & Beverages");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Premium export lot", categoryId: 6 }), "Leather & Hides");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Industrial raw material", categoryId: 12 }), "Chemicals & Plastics");
  assert.equal(resolveInternationalB2BListingCategory({ productName: "Special offer", categoryId: 15 }), "Other");
});

test("uses the canonical posting id only as a fallback for sparse legacy products", () => {
  assert.equal(resolveInternationalB2BCategory({ categoryId: 10 }), "Machinery & Equipment");
  assert.equal(resolveInternationalB2BCategory({ categoryId: 14 }), "Energy & Power");
});

test("normalizes Local B2B stored category labels into marketplace categories", () => {
  assert.equal(resolveLocalB2BCategory({ category: "Bulk Grains & Produce" }), "Agriculture & Food");
  assert.equal(resolveLocalB2BCategory({ category: "Vehicles & Machinery" }), "Automotive & Transport");
  assert.equal(resolveLocalB2BCategory({ category: "Packaging Materials" }), "Packaging & Printing");
});
