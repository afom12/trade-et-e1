import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toMinorUnits, formatMinor, describePrice } from "../features/africa-trade/lib/money";
import {
  buildPrice,
  catalogRowToCard,
  catalogRowToDetail,
  compareListings,
  detectCurrencyInText,
  detectUnitInText,
  parseCertifications,
  parsePriceTiers,
  safeImageUrl,
  sellerRowToCard,
  type CatalogDetailRow,
  type SellerRow,
} from "../features/africa-trade/data/mappers";
import { categoryFromB2bId, categoryFromCatalogText } from "../features/africa-trade/data/categories";
import type { AfricaListingCard } from "../features/africa-trade/types";

describe("money", () => {
  it("converts decimals to minor units without float error", () => {
    assert.equal(toMinorUnits("0.29"), 29);
    assert.equal(toMinorUnits("2.45"), 245);
    assert.equal(toMinorUnits("1200"), 120000);
    assert.equal(toMinorUnits("2.455"), 246);
    assert.equal(toMinorUnits(19.99), 1999);
    assert.equal(toMinorUnits("-1"), null);
    assert.equal(toMinorUnits("abc"), null);
    assert.equal(toMinorUnits(null), null);
  });

  it("formats only with a known currency", () => {
    assert.match(formatMinor(245, "USD"), /2\.45/);
    assert.equal(describePrice({ display: "ETB 240 / kg", amountMinor: null, currency: null, unit: null }), "ETB 240 / kg");
    assert.equal(describePrice({ display: "", amountMinor: null, currency: null, unit: null }), "Price on request");
    assert.match(describePrice({ display: "x", amountMinor: 24000, currency: "ETB", unit: "kg" }), /240.*\/ kg/);
  });
});

describe("price parsing", () => {
  it("reads ISO currency codes written in the price text, never symbols", () => {
    assert.equal(detectCurrencyInText("2.45 USD"), "USD");
    assert.equal(detectCurrencyInText("ETB 240 / kg"), "ETB");
    assert.equal(detectCurrencyInText("$4,250 / Metric Ton"), null);
    assert.equal(detectCurrencyInText("Price on request"), null);
  });

  it("reads a trailing '/ unit'", () => {
    assert.equal(detectUnitInText("ETB 240 / kg"), "kg");
    assert.equal(detectUnitInText("$4,250 / Metric Ton"), "Metric Ton");
    assert.equal(detectUnitInText("ETB 2,850,000"), null);
  });

  it("never shows an amount without a currency", () => {
    const price = buildPrice({ text: "$4,250 / Metric Ton", amount: "4250" });
    assert.equal(price.amountMinor, null);
    assert.equal(price.currency, null);
    assert.equal(price.display, "$4,250 / Metric Ton");
  });

  it("prefers an explicit currency column", () => {
    const price = buildPrice({ text: "2.45", amount: "2.45", currency: "usd", unit: "kg" });
    assert.deepEqual(price, { display: "2.45", amountMinor: 245, currency: "USD", unit: "kg" });
  });
});

describe("tiers and certifications", () => {
  it("keeps valid tiers sorted and drops malformed ones", () => {
    const tiers = parsePriceTiers([
      { minQuantity: 2000, maxQuantity: null, price: "2.10" },
      { minQuantity: 500, maxQuantity: 1999, price: "2.45" },
      { minQuantity: -1, price: "1" },
      { minQuantity: 10, maxQuantity: 5, price: "1" },
      "nonsense",
    ]);
    assert.deepEqual(tiers, [
      { minQuantity: 500, maxQuantity: 1999, amountMinor: 245 },
      { minQuantity: 2000, maxQuantity: null, amountMinor: 210 },
    ]);
    assert.deepEqual(parsePriceTiers(null), []);
  });

  it("defaults certifications to supplier-declared", () => {
    assert.deepEqual(parseCertifications([{ name: "HACCP", issuer: "SGS" }, { name: "Organic", status: "VERIFIED" }, { name: "" }]), [
      { name: "HACCP", issuer: "SGS", status: "SELF_DECLARED" },
      { name: "Organic", issuer: null, status: "VERIFIED" },
    ]);
  });
});

describe("image safety", () => {
  it("allows https and site paths only", () => {
    assert.equal(safeImageUrl("https://cloud.appwrite.io/x.png"), "https://cloud.appwrite.io/x.png");
    assert.equal(safeImageUrl("/images/cocoa.png"), "/images/cocoa.png");
    for (const bad of ["http://example.com/x.png", "javascript:alert(1)", "data:image/png;base64,AA", "//evil.com/x.png", "", null]) {
      assert.equal(safeImageUrl(bad), null, String(bad));
    }
  });
});

describe("categories", () => {
  it("maps both sources onto one vocabulary", () => {
    assert.equal(categoryFromCatalogText("Agriculture").key, "agriculture");
    assert.equal(categoryFromCatalogText("Building").key, "construction");
    assert.equal(categoryFromCatalogText("Something new").key, "other");
    assert.equal(categoryFromB2bId(1).key, "agriculture");
    assert.equal(categoryFromB2bId(10).key, "machinery");
    assert.equal(categoryFromB2bId(null).key, "other");
  });
});

const verifiedCompany = {
  id: "co1",
  displayName: "Kericho Exporters Ltd",
  countryCode: "KE",
  city: "Kericho",
  status: "VERIFIED",
  logoUrl: null,
  yearEstablished: 2011,
  verification: { reviewedAt: new Date("2026-03-12T00:00:00Z") },
};

function catalogRow(overrides: Partial<CatalogDetailRow> = {}): CatalogDetailRow {
  return {
    id: "cat1",
    legacyId: null,
    title: "CTC black tea",
    price: "ETB 180 / kg",
    priceAmount: "180",
    currency: null,
    priceUnit: null,
    category: "Agriculture",
    country: "Kenya",
    countryCode: "ke",
    image: "/images/kenyan-tea.png",
    seller: "Kericho Tea Co-op",
    moq: null,
    availability: null,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    company: null,
    description: null,
    images: [],
    priceTiers: null,
    leadTimeDays: null,
    supplyCapacity: null,
    packaging: null,
    hsCode: null,
    incoterms: [],
    loadingPort: null,
    samplesAvailable: null,
    certifications: null,
    ...overrides,
  };
}

describe("listing mapping (audit C1)", () => {
  it("never invents MOQ, rating, reviews or verification for a catalogue row", () => {
    const card = catalogRowToCard(catalogRow());
    assert.equal(card.moq, null);
    assert.equal(card.supplier, null);
    assert.equal(card.sellerLabel, "Kericho Tea Co-op");
    assert.equal("rating" in card, false);
    assert.equal("reviews" in card, false);
    assert.equal("verified" in card, false);
    assert.equal(card.price.currency, "ETB");
    assert.equal(card.price.amountMinor, 18000);
    assert.equal(card.href, "/marketplace/africa/product/cat1");
  });

  it("uses the linked company and its real verification status", () => {
    const card = catalogRowToCard(catalogRow({ company: verifiedCompany }));
    assert.equal(card.sellerLabel, null);
    assert.equal(card.supplier?.verified, true);
    assert.equal(card.supplier?.verifiedAt, "2026-03-12T00:00:00.000Z");
    assert.equal(card.supplier?.profileUrl, "/company/co1");

    const pending = catalogRowToCard(catalogRow({ company: { ...verifiedCompany, status: "PENDING_VERIFICATION" } }));
    assert.equal(pending.supplier?.verified, false);
    assert.equal(pending.supplier?.verifiedAt, null);
  });

  it("labels the original sample rows and never shows their stored seller name", () => {
    const sample = catalogRowToCard(catalogRow({ legacyId: "africa-seed-1", seller: "Dangote Agri Equipment Ltd" }));
    assert.equal(sample.isSample, true);
    assert.equal(sample.sellerLabel, null);
    assert.equal(sample.supplier, null);
    // Linking a real supplier company makes it a normal listing.
    const linked = catalogRowToCard(catalogRow({ legacyId: "africa-seed-1", company: verifiedCompany }));
    assert.equal(linked.isSample, false);
    assert.equal(catalogRowToCard(catalogRow()).isSample, false);
  });

  it("drops price tiers when the currency is unknown", () => {
    const detail = catalogRowToDetail(catalogRow({ price: "180 / kg", priceTiers: [{ minQuantity: 1, price: "1" }] }));
    assert.equal(detail.price.currency, null);
    assert.deepEqual(detail.priceTiers, []);
  });

  it("ignores B2bProduct's column-default currency and reads the seller's text", () => {
    const row: SellerRow = {
      id: "b1",
      productName: "Sesame",
      price: "1450 USD",
      priceAmount: "1450",
      categoryId: 2,
      quantity: "1 container",
      image: null,
      createdAt: new Date("2026-11-02T00:00:00Z"),
      company: verifiedCompany,
    };
    const card = sellerRowToCard(row);
    assert.equal(card.price.currency, "USD");
    assert.equal(card.source, "seller");
    assert.equal(card.categoryKey, "agriculture");
    assert.equal(card.countryCode, "ke");
    assert.equal(card.image, null);
  });
});

function card(id: string, source: "catalog" | "seller", createdAt: string, amountMinor: number | null, currency: string | null): AfricaListingCard {
  return {
    id,
    source,
    href: "",
    title: id,
    categoryKey: "other",
    categoryLabel: "Other",
    countryCode: "ke",
    countryName: "Kenya",
    image: null,
    price: { display: "", amountMinor, currency, unit: null },
    moq: null,
    availability: null,
    supplier: null,
    sellerLabel: null,
    isSample: false,
    createdAt,
  };
}

describe("merging both sources", () => {
  const rows = [
    card("c-new", "catalog", "2026-11-05T00:00:00Z", 500, "USD"),
    card("s-old", "seller", "2026-10-01T00:00:00Z", 900, "USD"),
    card("c-etb", "catalog", "2026-11-04T00:00:00Z", 100, "ETB"),
    card("c-none", "catalog", "2026-11-06T00:00:00Z", null, null),
  ];

  it("relevance: seller posts first, then newest", () => {
    assert.deepEqual([...rows].sort(compareListings("relevance")).map((r) => r.id), ["s-old", "c-none", "c-new", "c-etb"]);
  });

  it("newest: by creation time across sources", () => {
    assert.deepEqual([...rows].sort(compareListings("newest")).map((r) => r.id), ["c-none", "c-new", "c-etb", "s-old"]);
  });

  it("price: grouped by currency, unpriced last, never mixing currencies", () => {
    assert.deepEqual([...rows].sort(compareListings("price_asc")).map((r) => r.id), ["c-etb", "c-new", "s-old", "c-none"]);
    assert.deepEqual([...rows].sort(compareListings("price_desc")).map((r) => r.id), ["c-etb", "s-old", "c-new", "c-none"]);
  });
});
