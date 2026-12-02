import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { editDistance, normalizeText, prepareQuery, scoreDocument, stem, tokenize, wordMatch } from "../features/africa-trade/lib/fuzzy";
import { buildSuggestions, filterEntries, relatedEntries, searchEntries, supplierEntries } from "../features/africa-trade/lib/index-search";
import { buildAfricaCatalogHref, parseAfricaCatalogQuery } from "../features/africa-trade/lib/catalog-query";
import type { IndexEntry } from "../features/africa-trade/server/search-index";

function entry(id: string, title: string, overrides: Partial<IndexEntry> = {}): IndexEntry {
  const categoryLabel = overrides.categoryLabel ?? "Agriculture & Agro-commodities";
  return {
    id,
    source: "catalog",
    href: `/marketplace/africa/product/${id}`,
    title,
    titleNorm: normalizeText(title),
    titleWords: tokenize(title),
    categoryKey: overrides.categoryKey ?? "agriculture",
    categoryLabel,
    categoryWords: tokenize(categoryLabel),
    supplierId: null,
    supplierName: null,
    supplierVerified: false,
    supplierWords: [],
    detailWords: [],
    countryCode: "gh",
    availability: null,
    currency: null,
    amountMinor: null,
    thumb: null,
    isSample: false,
    createdAt: "2026-11-01T00:00:00.000Z",
    ...overrides,
  };
}

const index: IndexEntry[] = [
  entry("shea1", "Raw Organic Shea Butter Unrefined", { supplierId: "co_tamale", supplierName: "Tamale Shea Co", supplierVerified: true, supplierWords: tokenize("Tamale Shea Co"), currency: "USD", amountMinor: 420 }),
  entry("shea2", "Shea Butter", { countryCode: "bf", currency: "USD", amountMinor: 390, createdAt: "2026-11-05T00:00:00.000Z" }),
  entry("shea3", "Shea Nuts Grade A", { supplierId: "co_tamale", supplierName: "Tamale Shea Co", supplierVerified: true, supplierWords: tokenize("Tamale Shea Co") }),
  entry("cocoa", "Premium Grade A Cocoa Beans", { currency: "USD", amountMinor: 250 }),
  entry("coffee", "Ethiopian Specialty Arabica Coffee Beans", { countryCode: "et", currency: "ETB", amountMinor: 24000 }),
  entry("tractor", "Tractor 100HP Heavy Duty", { categoryKey: "machinery", categoryLabel: "Machinery & Equipment", categoryWords: tokenize("Machinery & Equipment"), countryCode: "ng" }),
  entry("pump", "Solar-Powered Irrigation Pump Systems", { categoryKey: "machinery", categoryLabel: "Machinery & Equipment", categoryWords: tokenize("Machinery & Equipment"), countryCode: "ke", availability: "IN_STOCK" }),
  entry("maize", "White Maize Grain", { countryCode: "zm" }),
  entry("sample", "Shea Butter Sample Jar", { isSample: true }),
];

const query = (params: Record<string, string>) => parseAfricaCatalogQuery(params);
const titles = (params: Record<string, string>) => searchEntries(index, query(params)).ordered.map((item) => item.id);

describe("fuzzy primitives", () => {
  it("normalises, stems and tokenises", () => {
    assert.equal(normalizeText("Café  Crème & Co."), "cafe creme and co");
    assert.equal(stem("beans"), "bean");
    assert.equal(stem("potatoes"), "potato");
    assert.equal(stem("berries"), "berry");
    assert.equal(stem("grass"), "grass");
    assert.deepEqual(tokenize("The Beans of Ghana"), ["bean", "ghana"]);
  });

  it("measures edit distance with transpositions", () => {
    assert.equal(editDistance("cooca", "cocoa"), 1);
    assert.equal(editDistance("buter", "butter"), 1);
    assert.equal(editDistance("machinary", "machinery"), 1);
    assert.equal(editDistance("shea", "rice", 1), 2);
  });

  it("matches words by exact, prefix, synonym and typo", () => {
    assert.equal(wordMatch("shea", "shea")?.kind, "exact");
    assert.equal(wordMatch("but", "butter")?.kind, "prefix");
    assert.equal(wordMatch("corn", "maize")?.kind, "synonym");
    assert.equal(wordMatch("buter", "butter")?.kind, "typo");
    assert.equal(wordMatch("tea", "pea"), null); // no typos allowed on 3-letter words
  });

  it("ranks exact names above partial and typo matches", () => {
    const doc = (title: string) => ({ titleNorm: normalizeText(title), titleWords: tokenize(title), categoryWords: [], supplierWords: [], detailWords: [] });
    const exact = scoreDocument(prepareQuery("shea butter"), doc("Shea Butter"));
    const partial = scoreDocument(prepareQuery("shea butter"), doc("Raw Organic Shea Butter Unrefined"));
    const typo = scoreDocument(prepareQuery("shea buter"), doc("Raw Organic Shea Butter Unrefined"));
    assert.ok(exact > partial, "exact beats partial");
    assert.ok(partial > typo, "partial beats typo");
    assert.equal(scoreDocument(prepareQuery("cocoa"), doc("Shea Butter")), 0);
  });
});

describe("catalogue search (requested examples)", () => {
  it("“shea buter” finds Shea Butter", () => {
    const ids = titles({ q: "shea buter" });
    assert.ok(ids.includes("shea1") && ids.includes("shea2"));
    assert.ok(!ids.includes("cocoa"));
  });

  it("“cooca beans” finds Cocoa Beans first", () => {
    assert.equal(titles({ q: "cooca beans" })[0], "cocoa");
  });

  it("“machinary” finds machinery products through the category", () => {
    const ids = titles({ q: "machinary" });
    assert.ok(ids.includes("tractor") && ids.includes("pump"));
    assert.ok(!ids.includes("shea1"));
  });

  it("partial words, plurals and synonyms work", () => {
    assert.ok(titles({ q: "trac" }).includes("tractor"));
    assert.ok(titles({ q: "bean" }).includes("coffee"));
    assert.ok(titles({ q: "corn" }).includes("maize"));
    assert.ok(titles({ q: "cacao" }).includes("cocoa"));
  });

  it("puts the exact product name first and real listings above samples", () => {
    const ids = titles({ q: "shea butter" });
    assert.equal(ids[0], "shea2");
    assert.ok(ids.indexOf("sample") > ids.indexOf("shea1"));
  });

  it("combines search with filters and sorts", () => {
    assert.deepEqual(titles({ q: "shea butter", country: "bf" }), ["shea2"]);
    assert.deepEqual(titles({ q: "shea", sort: "price_asc", currency: "USD" }), ["shea2", "shea1"]);
    assert.deepEqual(titles({ q: "pump", availability: "in_stock" }), ["pump"]);
    assert.deepEqual(titles({ q: "shea", supplier: "co_tamale", sort: "name" }), ["shea1", "shea3"]);
  });

  it("falls back to closest title matches when no listing matches every word", () => {
    const result = searchEntries(index, query({ q: "shea zzzzzz" }));
    assert.equal(result.fallback, true);
    assert.ok(result.ordered.some((item) => item.id === "shea1"));
  });

  it("returns nothing for unrelated text instead of random products", () => {
    assert.deepEqual(titles({ q: "helicopter" }), []);
  });
});

describe("filters on the index", () => {
  it("mirrors the database filters", () => {
    assert.deepEqual(filterEntries(index, query({ verified: "1" })).map((item) => item.id).sort(), ["shea1", "shea3"]);
    assert.deepEqual(filterEntries(index, query({ currency: "USD", minPrice: "3", maxPrice: "5" })).map((item) => item.id), ["shea1", "shea2"]);
    assert.deepEqual(filterEntries(index, query({ category: "machinery" })).map((item) => item.id), ["tractor", "pump"]);
  });
});

describe("autocomplete suggestions", () => {
  it("suggests matching products, categories, suppliers and phrases from real data", () => {
    const result = buildSuggestions(index, "shea");
    assert.ok(result.products.length >= 3 && result.products.length <= 5);
    assert.equal(result.categories[0].key, "agriculture");
    assert.equal(result.suppliers[0].name, "Tamale Shea Co");
    assert.ok(result.phrases.includes("Shea Butter"));
    assert.equal(result.totalMatches, 4);
  });

  it("tolerates typos and respects an applied filter scope", () => {
    assert.ok(buildSuggestions(index, "shea buter").products.some((product) => product.id === "shea1"));
    const scoped = buildSuggestions(index, "shea", query({ country: "bf" }));
    assert.deepEqual(scoped.products.map((product) => product.id), ["shea2"]);
  });

  it("returns empty results for blank input", () => {
    assert.equal(buildSuggestions(index, "   ").products.length, 0);
  });
});

describe("related products", () => {
  it("prefers listings that share product-name words, then category", () => {
    const shea = index.find((item) => item.id === "shea2")!;
    const related = relatedEntries(index, shea, 5).map((item) => item.id);
    assert.ok(!related.includes("shea2"), "never the product itself");
    assert.ok(related.indexOf("shea1") < related.indexOf("cocoa"), "shea before other agriculture");
    assert.ok(!related.includes("tractor"), "unrelated category and name are excluded");
  });

  it("lists other products from the same supplier", () => {
    const shea1 = index.find((item) => item.id === "shea1")!;
    assert.deepEqual(supplierEntries(index, shea1).map((item) => item.id), ["shea3"]);
    assert.deepEqual(supplierEntries(index, index.find((item) => item.id === "cocoa")!), []);
  });
});

describe("catalogue URL", () => {
  it("parses and keeps supplier, name sort and view", () => {
    const parsed = parseAfricaCatalogQuery({ supplier: "co_123456", sort: "name", view: "list" });
    assert.equal(parsed.supplier, "co_123456");
    assert.equal(parsed.sort, "name");
    assert.equal(buildAfricaCatalogHref(parsed, { page: 3 }), "/marketplace/africa/products?supplier=co_123456&sort=name&page=3&view=list");
    assert.equal(parseAfricaCatalogQuery({ supplier: "../x" }).supplier, null);
  });
});
