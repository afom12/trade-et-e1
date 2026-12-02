/**
 * Parity: the "postgres" search engine must return exactly what the "memory"
 * engine returns — same listings, same order — on the same database.
 *
 * Needs a LOCAL database with the search migrations applied. Refuses anything
 * that is not 127.0.0.1 / localhost.
 *
 *   PARITY_DATABASE_URL=postgresql://…@127.0.0.1:5432/trade_et_e_test npx tsx --test integration/africa-search-parity.test.ts
 *
 * Not part of `npm run test:unit` (that suite never touches a database).
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

const url = process.env.PARITY_DATABASE_URL ?? "";
const host = (() => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
})();
if (host !== "127.0.0.1" && host !== "localhost") {
  throw new Error("PARITY_DATABASE_URL must point to a local database (127.0.0.1 / localhost).");
}
// lib/prisma reads DATABASE_URL when it is first imported.
process.env.DATABASE_URL = url;
process.env.DIRECT_URL = url;

type Modules = {
  prisma: typeof import("../lib/prisma").default;
  normalizeText: typeof import("../features/africa-trade/lib/fuzzy").normalizeText;
  parse: typeof import("../features/africa-trade/lib/catalog-query").parseAfricaCatalogQuery;
  search: typeof import("../features/africa-trade/lib/index-search");
  index: typeof import("../features/africa-trade/server/search-index");
  postgres: typeof import("../features/africa-trade/server/search-postgres");
};
let m: Modules;
let memoryIndex: Awaited<ReturnType<Modules["index"]["buildSearchIndex"]>>;

before(async () => {
  m = {
    prisma: (await import("../lib/prisma")).default,
    normalizeText: (await import("../features/africa-trade/lib/fuzzy")).normalizeText,
    parse: (await import("../features/africa-trade/lib/catalog-query")).parseAfricaCatalogQuery,
    search: await import("../features/africa-trade/lib/index-search"),
    index: await import("../features/africa-trade/server/search-index"),
    postgres: await import("../features/africa-trade/server/search-postgres"),
  };
  memoryIndex = await m.index.buildSearchIndex();
});
after(async () => {
  await m?.prisma.$disconnect();
});

const key = (entry: { source: string; id: string }) => `${entry.source}:${entry.id}`;

const QUERIES: Array<Record<string, string>> = [
  { q: "rice" }, { q: "salt" }, { q: "shea buter" }, { q: "cooca beans" }, { q: "100 hp" }, { q: "shoes" },
  { q: "ቡና" }, { q: "buna" }, { q: "selit" }, { q: "jebena" }, { q: "coffee pot" }, { q: "co" }, { q: "!!!" },
  { q: "premium" }, // a very broad term
  { q: "helicopter" }, // no match
  // Search combined with filters and sorts.
  { q: "shea", country: "gh" }, { q: "coffee", sort: "price_asc" }, { q: "tractor", category: "machinery" }, { q: "coffee", sort: "name" },
];

describe("search engines return the same results", () => {
  const rows: string[] = [];
  after(() => console.log(`\n${"query".padEnd(34)} memory  postgres  same   page1  pages1-10\n${rows.join("\n")}`));

  for (const params of QUERIES) {
    const label = JSON.stringify(params);
    it(label, async () => {
      const query = m.parse(params);
      if (!query.q) {
        // "!!!" is browsing (Batch 1 #4): neither engine is asked; both return the normal catalogue.
        rows.push(`${label.padEnd(34)} browse  browse    yes (not a search)`);
        return;
      }
      const memory = m.search.searchEntries(memoryIndex, query);
      const postgres = await m.postgres.searchWithPostgres(query, m.postgres.uncachedDependencies);
      const same = JSON.stringify(memory.ordered.map(key)) === JSON.stringify(postgres.ordered.map(key)) && memory.fallback === postgres.fallback;
      const prefixSame = (n: number) => JSON.stringify(memory.ordered.slice(0, n).map(key)) === JSON.stringify(postgres.ordered.slice(0, n).map(key));
      rows.push(
        `${label.padEnd(34)} ${String(memory.ordered.length).padStart(6)}  ${String(postgres.ordered.length).padStart(8)}  ${(same ? "yes" : "NO").padEnd(5)}  ${(prefixSame(12) ? "same" : "DIFF").padEnd(5)}  ${prefixSame(120) ? "same" : "DIFF"}${postgres.capped ? "  (capped)" : ""}`,
      );
      // Short messages only: a full deepEqual diff of thousands of keys exhausts memory.
      const firstDifference = () => {
        const a = memory.ordered.map(key);
        const b = postgres.ordered.map(key);
        const i = a.findIndex((value, index) => value !== b[index]);
        return i === -1 ? `lengths ${a.length} vs ${b.length}` : `first difference at position ${i}: memory ${a[i]} vs postgres ${b[i] ?? "(none)"}`;
      };
      assert.equal(postgres.fallback, memory.fallback, `${label}: "closest matches" fallback differs`);
      if (!postgres.capped) {
        // Below the candidate limit: identical, in full.
        assert.ok(same, `${label}: ${firstDifference()}`);
      } else {
        // Above the limit only the best candidates are ranked: the first page must match;
        // the rest of the difference is reported in the table above.
        assert.ok(prefixSame(12), `${label} (capped): first page differs — ${firstDifference()}`);
      }
    });
  }
});

describe("suggestions match", () => {
  for (const q of ["shea buter", "ቡና", "buna", "coffee pot", "machinary", "premium"]) {
    it(q, async () => {
      const memory = m.search.buildSuggestions(memoryIndex, q, null);
      const postgres = await m.postgres.suggestWithPostgres(q, null, m.postgres.uncachedDependencies);
      assert.deepEqual(postgres.products.map((p) => p.id), memory.products.map((p) => p.id));
      assert.deepEqual(postgres.categories, memory.categories);
      assert.deepEqual(postgres.suppliers.map((s) => s.id), memory.suppliers.map((s) => s.id));
      assert.deepEqual(postgres.phrases, memory.phrases);
      // totalMatches counts every match; the postgres engine counts its (up to 200) candidates.
      assert.equal(postgres.totalMatches, Math.min(memory.totalMatches, postgres.totalMatches));
    });
  }
});

describe("related products match", () => {
  it("for a spread of listings", async () => {
    const sample = memoryIndex.filter((_, i) => i % Math.max(1, Math.floor(memoryIndex.length / 8)) === 0).slice(0, 8);
    for (const current of sample) {
      const fromSupplier = m.search.supplierEntries(memoryIndex, current, 12);
      const supplierKeys = new Set(fromSupplier.map(key));
      const related = m.search.relatedEntries(memoryIndex, current, 12 + supplierKeys.size).filter((e) => !supplierKeys.has(key(e))).slice(0, 12);
      const postgres = await m.postgres.recommendWithPostgres(current, 12);
      assert.deepEqual(postgres.related.map(key), related.map(key), `related for ${key(current)}`);
      assert.deepEqual(postgres.fromSupplier.map(key), fromSupplier.map(key), `same supplier for ${key(current)}`);
    }
  });
});

describe("SQL search_normalize() equals TypeScript normalizeText()", () => {
  it("on tricky input", async () => {
    const inputs = ["Café Crème & Co.", "Tractor 100HP Heavy-Duty", "Jute bags 50kg, 2.5kg pack", "ቡና፣ ማር።", "ቡና፡ማር", "Shea butter df8ee5a5", "ÆØÅ straße", "Œuvre Đakovo Łódź", "5kgs 2kgbag 3 l 10ml", "!!!", ""];
    for (const input of inputs) {
      const [row] = await m.prisma.$queryRaw<Array<{ n: string | null }>>`SELECT public.search_normalize(${input}) AS n`;
      assert.equal(row.n ?? "", m.normalizeText(input), JSON.stringify(input));
    }
  });
});
