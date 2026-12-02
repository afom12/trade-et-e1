import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { editDistance, highlightRanges, normalizeText, prepareQuery, scoreDocument, stem, tokenize, wordMatch } from "../features/africa-trade/lib/fuzzy";
import { buildSuggestions, filterEntries, relatedEntries, searchEntries, supplierEntries } from "../features/africa-trade/lib/index-search";
import { AFRICA_SEARCH_MAX_LENGTH, buildAfricaCatalogHref, parseAfricaCatalogQuery } from "../features/africa-trade/lib/catalog-query";
import type { IndexEntry } from "../features/africa-trade/server/search-index";
import { buildSearchPlan, groupVocabulary, matchingCategoryKeys, typoWords, wordOperands } from "../features/africa-trade/lib/search-plan";
import { resolveRequestedListingCategory } from "../lib/marketplace-product-categories";
import { PUBLIC_SEARCH_RATE_LIMIT, PUBLIC_SEARCH_RATE_WINDOW_MS } from "../lib/search-rate-limit";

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
    // Limit 10: equally scored same-category listings are ordered newest first, then by id.
    const related = relatedEntries(index, shea, 10).map((item) => item.id);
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

describe("search precision (batch 1)", () => {
  const doc = (title: string, detail = "", category = "Agriculture") => ({
    titleNorm: normalizeText(title),
    titleWords: tokenize(title),
    categoryWords: tokenize(category),
    supplierWords: [],
    detailWords: tokenize(detail),
  });
  const score = (q: string, d: ReturnType<typeof doc>) => scoreDocument(prepareQuery(q), d);

  it("#1: “rice” no longer matches a description that says “price”", () => {
    assert.equal(score("rice", doc("Sesame seeds", "Best price for export")), 0);
    assert.ok(score("rice", doc("Long grain rice")) > 0);
  });

  it("#1: short words get no typos — “salt” ≠ malt, “corn” ≠ cord", () => {
    assert.equal(score("salt", doc("Barley malt extract")), 0);
    assert.equal(score("corn", doc("Braided cotton cord", "", "Textiles")), 0);
    assert.equal(wordMatch("salt", "malt"), null);
    assert.equal(wordMatch("corn", "cord"), null);
  });

  it("#1: typos need the same first letter and at least 5 letters", () => {
    assert.equal(wordMatch("cooca", "cocoa")?.kind, "typo");
    assert.equal(wordMatch("buter", "butter")?.kind, "typo");
    assert.equal(wordMatch("hsea", "shea"), null); // first letter differs
    assert.equal(wordMatch("ocoa", "cocoa"), null);
  });

  it("#1: descriptions match exactly or by prefix, never by typo", () => {
    assert.equal(score("organik", doc("Raw beans", "Certified organic farm")), 0);
    assert.ok(score("organik", doc("Organic raw beans")) > 0, "typo still works in the title");
    assert.ok(score("organic", doc("Raw beans", "Certified organic farm")) > 0, "exact description match still works");
  });

  it("#4: punctuation or stop-word-only queries become browsing", () => {
    assert.equal(parseAfricaCatalogQuery({ q: "!!!" }).q, null);
    assert.equal(parseAfricaCatalogQuery({ q: "the" }).q, null);
    assert.equal(parseAfricaCatalogQuery({ q: "  and  of " }).q, null);
    assert.equal(parseAfricaCatalogQuery({ q: "shea!!" }).q, "shea!!");
  });

  it("#11: starts-with matching needs 3 letters", () => {
    assert.equal(wordMatch("co", "cocoa"), null);
    assert.equal(wordMatch("co", "coffee"), null);
    assert.equal(wordMatch("coc", "cocoa")?.kind, "prefix");
    // "co" still matches the exact word "Co" (supplier "Tamale Shea Co"), but no longer cocoa / coffee.
    const ids = titles({ q: "co" });
    assert.ok(!ids.includes("cocoa") && !ids.includes("coffee"));
    assert.deepEqual(ids.sort(), ["shea1", "shea3"]);
  });

  it("#10: number and unit match written together or apart", () => {
    assert.ok(score("100 hp", doc("Tractor 100HP Heavy Duty")) > 0);
    assert.ok(score("100hp", doc("Tractor 100 HP")) > 0);
    assert.ok(score("50 kg", doc("Jute bags 50kg")) > 0);
    assert.equal(normalizeText("2.5kg pack"), "2 5 kg pack");
    assert.equal(normalizeText("Shea butter df8ee5a5"), "shea butter df8ee5a5", "product codes stay intact");
  });

  it("#14: plural rules and exceptions", () => {
    assert.deepEqual(tokenize("shoes"), tokenize("shoe"));
    assert.equal(stem("potatoes"), "potato");
    assert.equal(stem("tomatoes"), "tomato");
    assert.equal(stem("news"), "news");
    assert.equal(stem("series"), "series");
    assert.equal(stem("glasses"), "glasses");
    assert.equal(stem("analysis"), "analysis");
    assert.equal(stem("boxes"), "box");
  });

  it("the requested examples still work", () => {
    assert.ok(titles({ q: "shea buter" }).includes("shea1"));
    assert.equal(titles({ q: "cooca beans" })[0], "cocoa");
    assert.ok(titles({ q: "machinary" }).includes("tractor"));
  });
});

describe("cache keys and rate limits (batch 2)", () => {
  it("#6: B2B category cache keys come from the fixed category list, never raw URL text", () => {
    assert.equal(resolveRequestedListingCategory("coffee"), "Coffee");
    assert.equal(resolveRequestedListingCategory("  COFFEE "), "Coffee");
    assert.equal(resolveRequestedListingCategory("All"), undefined);
    assert.equal(resolveRequestedListingCategory("x".repeat(5000)), undefined);
    assert.equal(resolveRequestedListingCategory("coffee'; DROP TABLE x;--"), undefined);
  });

  it("#7: public text search is capped per visitor, with a generous limit", () => {
    assert.equal(PUBLIC_SEARCH_RATE_LIMIT, 120);
    assert.equal(PUBLIC_SEARCH_RATE_WINDOW_MS, 10 * 60 * 1000);
  });
});

describe("Amharic and local names (batch 3)", () => {
  const local: IndexEntry[] = [
    entry("coffee", "Ethiopian Arabica Coffee Beans"),
    entry("amcoffee", "ቡና ከሲዳማ"), // listing titled in Amharic
    entry("teff", "Teff flour"),
    entry("honey", "Natural forest honey"),
    entry("berbere", "Hot chili powder"),
    entry("spice", "Mixed spice blend"),
    entry("pot", "Clay coffee pot, handmade"),
    entry("jebena", "Handmade jebena"),
    entry("rice", "Long grain rice"),
  ];
  const find = (q: string) => searchEntries(local, parseAfricaCatalogQuery({ q })).ordered.map((item) => item.id);

  it("spells out letters that have no accent to strip, like PostgreSQL unaccent", () => {
    assert.equal(normalizeText("ÆØÅ straße"), "aeoa strasse");
    assert.equal(normalizeText("Œuvre Łódź"), "oeuvre lodz");
    assert.ok(titles({ q: "strasse" }).length === 0, "no false matches introduced");
  });

  it("keeps Ge'ez letters and splits on Ethiopic punctuation", () => {
    assert.equal(normalizeText("ቡና፣ ማር።"), "ቡና ማር");
    assert.deepEqual(tokenize("ቡና፡ማር"), ["ቡና", "ማር"]);
    assert.deepEqual(tokenize("ቡና"), ["ቡና"]);
  });

  it("Amharic-script queries are searches, not browsing", () => {
    assert.equal(parseAfricaCatalogQuery({ q: "ቡና" }).q, "ቡና");
    assert.equal(parseAfricaCatalogQuery({ q: "።፣" }).q, null, "Ethiopic punctuation alone is still nothing to search");
  });

  it("“ቡና” and “buna” both find coffee, and “coffee” finds the Amharic listing", () => {
    for (const q of ["ቡና", "buna", "bunna"]) {
      const ids = find(q);
      assert.ok(ids.includes("coffee") && ids.includes("amcoffee"), `${q} → ${ids}`);
      assert.ok(!ids.includes("rice"));
    }
    assert.ok(find("coffee").includes("amcoffee"));
  });

  it("transliterations and Amharic spellings of the same word meet", () => {
    for (const q of ["ጤፍ", "teff", "tef", "taf"]) assert.ok(find(q).includes("teff"), q);
    assert.ok(find("ማር").includes("honey"));
    assert.ok(find("berbere").includes("berbere"), "berbere → chili");
    assert.ok(find("በርበሬ").includes("spice"), "berbere → spice");
  });

  it("English names of one local entry are not made synonyms of each other", () => {
    // berbere maps to chili, pepper and spice, but "pepper" must not match every spice listing.
    assert.ok(!find("pepper").includes("spice"));
    assert.ok(find("pepper").includes("berbere"), "pepper ↔ chili was already an English synonym");
  });

  it("phrase synonyms: jebena ↔ coffee pot, in both directions", () => {
    const jebena = find("jebena");
    assert.ok(jebena.includes("pot") && jebena.includes("jebena"));
    assert.ok(!jebena.includes("coffee"), "jebena is a coffee pot, not coffee beans");
    assert.ok(find("ጀበና").includes("pot"));
    const pot = find("coffee pot");
    assert.ok(pot.includes("pot") && pot.includes("jebena"));
  });

  it("highlights and suggests Amharic text", () => {
    assert.deepEqual(highlightRanges("ቡና ከሲዳማ", prepareQuery("ቡና")), [[0, 2]]);
    const suggestions = buildSuggestions(local, "ቡና");
    assert.ok(suggestions.products.some((product) => product.id === "amcoffee"));
    assert.ok(suggestions.products.some((product) => product.id === "coffee"));
  });

  it("edge cases still behave", () => {
    assert.deepEqual(find("helicopter"), []);
    assert.equal(parseAfricaCatalogQuery({ q: "!!!" }).q, null);
    assert.equal(parseAfricaCatalogQuery({ q: "ቡና".repeat(200) }).q?.length, AFRICA_SEARCH_MAX_LENGTH);
  });
});

describe("PostgreSQL candidate plan (#3)", () => {
  const vocabulary = groupVocabulary(["cocoa", "butter", "shea", "machinery", "sesame", "coffee", "berries", "ቡና", "salt", "malt", "price"]);
  const plan = (q: string) => buildSearchPlan(prepareQuery(q), vocabulary);

  it("expands a word into prefix, “-ies” plural and synonym operands", () => {
    assert.deepEqual(wordOperands("shoe"), ["'shoe':*"]);
    assert.deepEqual(wordOperands("berry"), ["'berry':*", "'berrie':*"]);
    assert.deepEqual(wordOperands("co"), ["'co'"], "below 3 letters: exact only");
    assert.match(plan("corn")!.variants[0][0].tsquery, /'maize':\*/);
  });

  it("adds exactly the vocabulary words the ranker accepts as typos", () => {
    assert.deepEqual(typoWords("cooca", vocabulary), ["cocoa"]);
    assert.deepEqual(typoWords("buter", vocabulary), ["butter"]);
    assert.deepEqual(typoWords("salt", vocabulary), [], "4 letters: no typos, so never “malt”");
    assert.deepEqual(typoWords("rice", vocabulary), [], "never “price”");
  });

  it("maps Amharic, transliterations and phrase synonyms", () => {
    const buna = plan("buna")!.variants[0][0].tsquery;
    assert.match(buna, /'ቡና'/);
    assert.match(buna, /'coffee':\*/);
    // AND, not <->: the index answers it directly; the ranker still checks word order.
    assert.match(plan("jebena")!.variants[0][0].tsquery, /\('coffee':\* & 'pot':\*\)/);
    const coffeePot = plan("coffee pot")!;
    assert.equal(coffeePot.variants.length, 2, "word-by-word reading plus the phrase reading");
    assert.match(coffeePot.variants[1][0].tsquery, /'jebena':\*/);
  });

  it("finds category matches, including typos", () => {
    assert.ok(matchingCategoryKeys("machinary").includes("machinery"));
    assert.ok(plan("machinary")!.variants[0][0].categoryKeys.includes("machinery"));
  });

  it("never puts anything but safe letters into a tsquery", () => {
    for (const q of ["coffee'); DROP TABLE x;--", "a|b & !c", "ቡና:* <->", "100% pure"]) {
      const result = plan(q);
      for (const variant of result?.variants ?? []) {
        // Only quoted safe words, optional :*, grouped with ( & ) and joined with |.
        const atom = String.raw`'[a-z0-9ሀ-፿]+'(:\*)?`;
        const group = String.raw`\(${atom}( & ${atom})+\)`;
        for (const term of variant) {
          assert.match(term.tsquery, new RegExp(String.raw`^((${group}|${atom})( \| (${group}|${atom}))*)?$`));
        }
      }
    }
    assert.equal(plan("!!!"), null);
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
