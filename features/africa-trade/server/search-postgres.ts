import { unstable_cache } from "next/cache";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { marketplaceCompanyWhere } from "@/lib/marketplace-seller-where";
import { AFRICA_TRADE_CATEGORIES, getAfricaCategory } from "../data/categories";
import { countryName } from "../data/countries";
import { prepareQuery, synonymsOf } from "../lib/fuzzy";
import { parseAfricaCatalogQuery } from "../lib/catalog-query";
import { buildSuggestions, relatedEntries, searchEntries, supplierEntries, type SuggestionResult } from "../lib/index-search";
import { buildSearchPlan, categoryAliasOperands, groupVocabulary, wordOperands, type TermPlan } from "../lib/search-plan";
import { publicCatalogListingWhere, publicSellerListingWhere } from "../policy/listing-visibility";
import type { AfricaCatalogQuery, AfricaListingSource } from "../types";
import { loadIndexEntries, type IndexEntry } from "./search-index";

/**
 * The "postgres" search engine (default). PostgreSQL finds a bounded set of
 * CANDIDATES with indexed full-text queries (see lib/search-plan.ts and the
 * migrations 20261202100000–20261202100300); only those rows are loaded, through
 * the public visibility policy, and ranked by the unchanged TypeScript ranker.
 *
 * Every OR branch of a candidate query is index-backed (search document,
 * companyId, categoryId), so PostgreSQL never has to normalise every listing.
 * All SQL values are bound parameters; the only raw fragments are the constant
 * index expressions below.
 */

/** Candidates per source. Same depth as the browsable catalogue (100 pages × 12). */
export const SEARCH_CANDIDATE_LIMIT = 1200;
const SUGGESTION_CANDIDATE_LIMIT = 200;
const RELATED_CANDIDATE_LIMIT = 400;
const COMPANY_MATCH_LIMIT = 5000;

// Must stay identical to the index expressions in the 20261202100100 / 100200 / 100300
// migrations, or PostgreSQL cannot use the indexes.
const CATALOG_DOC = Prisma.raw(
  `to_tsvector('simple'::regconfig, public.search_normalize(coalesce(a."title", '') || ' ' || coalesce(a."category", '') || ' ' || coalesce(a."seller", '') || ' ' || coalesce(a."description", '') || ' ' || coalesce(a."packaging", '') || ' ' || coalesce(a."hsCode", '')))`,
);
const SELLER_DOC = Prisma.raw(
  `to_tsvector('simple'::regconfig, public.search_normalize(coalesce(b."productName", '') || ' ' || coalesce(b."description", '') || ' ' || coalesce(b."quality", '')))`,
);
const COMPANY_DOC = Prisma.raw(`to_tsvector('simple'::regconfig, public.search_normalize(coalesce(c."displayName", '')))`);
// Ordering only (which candidates to keep when there are more than the limit): the
// lower-cased title. About 20x cheaper per row than search_normalize() (measured: 1.8 s
// for 42k rows at 200k listings), at the cost of ignoring accents and glued units in
// this ordering. Retrieval always uses the exact, normalised index above.
const CATALOG_TITLE = Prisma.raw(`to_tsvector('simple'::regconfig, lower(coalesce(a."title", '')))`);
const SELLER_TITLE = Prisma.raw(`to_tsvector('simple'::regconfig, lower(coalesce(b."productName", '')))`);

const ALL_CATALOG_ALIASES = AFRICA_TRADE_CATEGORIES.filter((c) => c.key !== "other").flatMap((c) => c.aliases.map((a) => a.toLowerCase()));
const ALL_B2B_IDS = AFRICA_TRADE_CATEGORIES.filter((c) => c.key !== "other").flatMap((c) => [...c.b2bCategoryIds]);

// ─── Vocabulary (for typo matching) and visibility lists ───────────────────

/** Distinct words of the fields where typos are allowed (titles, categories, supplier names). Uncached. */
export async function loadVocabulary(): Promise<string[]> {
  const rows = await prisma.$queryRaw<Array<{ word: string }>>(Prisma.sql`
    SELECT word FROM ts_stat($q$SELECT to_tsvector('simple'::regconfig, public.search_normalize(coalesce("title", '') || ' ' || coalesce("category", '') || ' ' || coalesce("seller", ''))) FROM "africa_products" WHERE "status" = 'APPROVED'$q$)
    UNION
    SELECT word FROM ts_stat($q$SELECT to_tsvector('simple'::regconfig, public.search_normalize(coalesce("productName", ''))) FROM "b2b_products" WHERE "status" = 'APPROVED'$q$)
    UNION
    SELECT word FROM ts_stat($q$SELECT to_tsvector('simple'::regconfig, public.search_normalize(coalesce("displayName", ''))) FROM "Company"$q$)`);
  return rows.map((row) => row.word);
}

/**
 * Cached for an hour and deliberately NOT tied to the listings tag: rebuilding
 * reads every title (measured 6.8 s at 200k listings), and listing edits are
 * frequent. Only typo matching uses it — a new listing's exact words are found
 * immediately by the full-text index; a misspelling of a brand-new word starts
 * matching within the hour. Next.js serves the cached copy while refreshing.
 */
const getVocabulary = unstable_cache(loadVocabulary, ["africa-trade-search-vocabulary-v2"], { revalidate: 3600 });

interface Visibility {
  /** Companies whose seller posts may show on Africa Trade (live AFRICA_B2B package, not suspended). */
  eligibleCompanyIds: string[];
  /** Suspended companies: their catalogue listings are hidden. */
  suspendedCompanyIds: string[];
}

/** Both lists come from the same Prisma rules the pages use (marketplaceCompanyWhere, SELLER_NOT_LOCKED). */
async function loadVisibility(now = new Date()): Promise<Visibility> {
  const [eligible, suspended] = await Promise.all([
    prisma.company.findMany({ where: { AND: [marketplaceCompanyWhere("AFRICA_B2B", now), { NOT: { status: "SUSPENDED" } }] }, select: { id: true } }),
    prisma.company.findMany({ where: { status: "SUSPENDED" }, select: { id: true } }),
  ]);
  return { eligibleCompanyIds: eligible.map((c) => c.id), suspendedCompanyIds: suspended.map((c) => c.id) };
}

/** Supplier companies whose name matches each tsquery (indexed lookup; passed on as id lists). */
async function companiesMatching(tsqueries: Iterable<string>): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>();
  await Promise.all(
    [...new Set(tsqueries)].filter(Boolean).map(async (tsquery) => {
      const rows = await prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        SELECT c."id" FROM "Company" c WHERE ${COMPANY_DOC} @@ to_tsquery('simple', ${tsquery}) LIMIT ${COMPANY_MATCH_LIMIT}`);
      result.set(tsquery, rows.map((row) => row.id));
    }),
  );
  return result;
}

// ─── SQL builders ──────────────────────────────────────────────────────────

const joinOr = (parts: Prisma.Sql[]) => Prisma.sql`(${Prisma.join(parts, " OR ")})`;

/** "Other" = none of the known categories. Not index-backed; only used when a query names "other". */
const CATALOG_OTHER = Prisma.sql`NOT (lower(btrim(a."category")) = ANY(${ALL_CATALOG_ALIASES}::text[]))`;
const SELLER_OTHER = Prisma.sql`(b."categoryId" IS NULL OR NOT (b."categoryId" = ANY(${ALL_B2B_IDS}::int[])))`;

/** Category filter (an AND condition, so it never blocks index use). */
function catalogCategoryFilter(key: string): Prisma.Sql {
  if (key === "other") return CATALOG_OTHER;
  const aliases = (getAfricaCategory(key)?.aliases ?? []).map((alias) => alias.toLowerCase());
  return Prisma.sql`lower(btrim(a."category")) = ANY(${aliases}::text[])`;
}
function sellerCategoryIds(keys: readonly string[]): number[] {
  return keys.filter((key) => key !== "other").flatMap((key) => [...(getAfricaCategory(key)?.b2bCategoryIds ?? [])]);
}

/** The ways one term can be satisfied: by the text, the supplier company's name, or the category. */
type Satisfier =
  | { kind: "text"; tsquery: string }
  | { kind: "company"; ids: string[] }
  | { kind: "category"; ids: number[] }
  | { kind: "other" };

function satisfiers(source: AfricaListingSource, term: TermPlan, companies: Map<string, string[]>): Satisfier[] {
  const result: Satisfier[] = [];
  // Catalogue category names go into the text query: the document contains the row's category.
  const text = source === "catalog" ? [term.tsquery, ...term.categoryKeys.flatMap(categoryAliasOperands)].filter(Boolean).join(" | ") : term.tsquery;
  if (text) result.push({ kind: "text", tsquery: text });
  const companyIds = term.tsquery ? companies.get(term.tsquery) ?? [] : [];
  if (companyIds.length) result.push({ kind: "company", ids: companyIds });
  if (source === "seller") {
    const categoryIds = sellerCategoryIds(term.categoryKeys);
    if (categoryIds.length) result.push({ kind: "category", ids: categoryIds });
  }
  if (term.categoryKeys.includes("other")) result.push({ kind: "other" });
  return result;
}

function* combinations<T>(lists: readonly T[][]): Generator<T[]> {
  if (!lists.length) {
    yield [];
    return;
  }
  const [first, ...rest] = lists;
  for (const item of first) for (const tail of combinations(rest)) yield [item, ...tail];
}

const intersect = <T,>(a: readonly T[] | null, b: readonly T[]): T[] => (a ? a.filter((value) => b.includes(value)) : [...b]);

/** Above this many combinations, use the plain (slower but always correct) AND-of-ORs form. */
const MAX_BRANCHES = 64;

/**
 * The text condition, written so the indexes answer it EXACTLY.
 *
 * A term can be satisfied in several ways (text, company name, category).
 * "AND of (text OR company …)" is correct but forces PostgreSQL to re-check
 * every row by re-normalising its whole document (measured: 765 ms for 2k
 * rows). So every combination of ways is listed instead — e.g. "addis
 * coffee" = (text has addis AND coffee) OR (text has coffee AND company is one
 * named Addis…) — and every branch is one full-text match (exact in the GIN
 * index) plus optional id lists (B-tree). Branches that are text-only merge
 * into a single full-text query. The result is the same set of rows.
 *
 * Each branch then runs as its own query and the ids are UNIONed. One query
 * with "branch OR branch" is equivalent, but the planner then often ignores the
 * search index (measured: a 676 ms sequential/companyId scan instead of 30 ms).
 */
function textBranches(source: AfricaListingSource, variants: TermPlan[][], companies: Map<string, string[]>): Prisma.Sql[] {
  const doc = source === "catalog" ? CATALOG_DOC : SELLER_DOC;
  const companyColumn = source === "catalog" ? Prisma.sql`a."companyId"` : Prisma.sql`b."companyId"`;
  const other = source === "catalog" ? CATALOG_OTHER : SELLER_OTHER;
  const textOnly = new Set<string>();
  const branches: Prisma.Sql[] = [];

  for (const terms of variants) {
    const options = terms.map((term) => satisfiers(source, term, companies));
    if (options.some((list) => !list.length)) continue; // a term nothing can satisfy: this reading is impossible
    if (options.reduce((count, list) => count * list.length, 1) > MAX_BRANCHES) {
      branches.push(Prisma.sql`(${Prisma.join(options.map((list) => joinOr(list.map((s) => satisfierSql(s, doc, companyColumn, other)))), " AND ")})`);
      continue;
    }
    for (const combo of combinations(options)) {
      const texts = combo.filter((s): s is Extract<Satisfier, { kind: "text" }> => s.kind === "text").map((s) => `(${s.tsquery})`);
      let companyIds: string[] | null = null;
      let categoryIds: number[] | null = null;
      let needsOther = false;
      for (const s of combo) {
        if (s.kind === "company") companyIds = intersect(companyIds, s.ids);
        else if (s.kind === "category") categoryIds = intersect(categoryIds, s.ids);
        else if (s.kind === "other") needsOther = true;
      }
      if ((companyIds && !companyIds.length) || (categoryIds && !categoryIds.length)) continue;
      if (!companyIds && !categoryIds && !needsOther) {
        textOnly.add(texts.join(" & "));
        continue;
      }
      const parts: Prisma.Sql[] = [];
      if (texts.length) parts.push(Prisma.sql`${doc} @@ to_tsquery('simple', ${texts.join(" & ")})`);
      if (companyIds) parts.push(Prisma.sql`${companyColumn} = ANY(${companyIds}::text[])`);
      if (categoryIds) parts.push(Prisma.sql`b."categoryId" = ANY(${categoryIds}::int[])`);
      if (needsOther) parts.push(other);
      branches.push(Prisma.sql`(${Prisma.join(parts, " AND ")})`);
    }
  }
  if (textOnly.size) branches.unshift(Prisma.sql`${doc} @@ to_tsquery('simple', ${[...textOnly].map((q) => `(${q})`).join(" | ")})`);
  return branches;
}

function satisfierSql(s: Satisfier, doc: Prisma.Sql, companyColumn: Prisma.Sql, other: Prisma.Sql): Prisma.Sql {
  if (s.kind === "text") return Prisma.sql`${doc} @@ to_tsquery('simple', ${s.tsquery})`;
  if (s.kind === "company") return Prisma.sql`${companyColumn} = ANY(${s.ids}::text[])`;
  if (s.kind === "category") return Prisma.sql`b."categoryId" = ANY(${s.ids}::int[])`;
  return other;
}

/** Filters, written so they never exclude a listing the TypeScript filter (filterEntries) would keep. */
function catalogFilters(query: AfricaCatalogQuery): Prisma.Sql[] {
  const filters: Prisma.Sql[] = [];
  if (query.category) filters.push(catalogCategoryFilter(query.category));
  if (query.country) {
    filters.push(Prisma.sql`(lower(btrim(a."countryCode")) = ${query.country} OR lower(btrim(a."country")) = ${countryName(query.country).toLowerCase()})`);
  }
  if (query.availability) filters.push(Prisma.sql`a."availability"::text = ${query.availability}`);
  if (query.verifiedOnly) filters.push(Prisma.sql`a."companyId" IN (SELECT c.id FROM "Company" c WHERE c."status" = 'VERIFIED')`);
  if (query.supplier) filters.push(Prisma.sql`a."companyId" = ${query.supplier}`);
  return filters;
}

function sellerFilters(query: AfricaCatalogQuery): Prisma.Sql[] | null {
  if (query.availability) return null; // seller posts have no availability
  const filters: Prisma.Sql[] = [];
  if (query.category) {
    filters.push(query.category === "other" ? SELLER_OTHER : Prisma.sql`b."categoryId" = ANY(${sellerCategoryIds([query.category])}::int[])`);
  }
  if (query.country) filters.push(Prisma.sql`b."companyId" IN (SELECT c.id FROM "Company" c WHERE lower(btrim(c."countryCode")) = ${query.country})`);
  if (query.verifiedOnly) filters.push(Prisma.sql`b."companyId" IN (SELECT c.id FROM "Company" c WHERE c."status" = 'VERIFIED')`);
  if (query.supplier) filters.push(Prisma.sql`b."companyId" = ${query.supplier}`);
  return filters;
}

interface CandidateOptions {
  query: AfricaCatalogQuery;
  /** OR between readings, AND between terms. */
  variants: TermPlan[][];
  /** Orders candidates when there are more than `limit` (title relevance, then newest). */
  rankQuery: string | null;
  /** The words as typed: titles containing them come first (the ranker scores them highest). */
  directQuery?: string | null;
  limit: number;
  visibility: Visibility;
}

async function findCandidateRefs({ query, variants, rankQuery, directQuery, limit, visibility }: CandidateOptions): Promise<Array<{ id: string; source: AfricaListingSource }>> {
  const companies = await companiesMatching(variants.flat().map((term) => term.tsquery));
  const sellerExtra = sellerFilters(query);
  // Mirrors the ranker as closely as SQL can, for when there are more matches than the limit:
  // real before sample, typed words before synonyms/typos, then title relevance normalised by
  // title length (the ranker's coverage bonus favours short titles), then newest.
  /** Ordering values, computed in each branch query so the merged result sorts without re-reading rows. */
  const orderColumns = (title: Prisma.Sql, alias: "a" | "b", sampleFirst: boolean) => {
    const a = Prisma.raw(alias);
    return Prisma.join(
      [
        sampleFirst ? Prisma.sql`(a."legacyId" LIKE 'africa-seed-%' AND a."companyId" IS NULL) AS o_sample` : Prisma.sql`false AS o_sample`,
        directQuery ? Prisma.sql`(${title} @@ to_tsquery('simple', ${directQuery})) AS o_direct` : Prisma.sql`false AS o_direct`,
        rankQuery ? Prisma.sql`ts_rank_cd(${title}, to_tsquery('simple', ${rankQuery}), 2) AS o_rank` : Prisma.sql`0::real AS o_rank`,
        Prisma.sql`${a}."createdAt" AS o_created`,
      ],
      ", ",
    );
  };
  const ORDER = Prisma.raw(`u.o_sample ASC, u.o_direct DESC, u.o_rank DESC, u.o_created DESC, u."id" DESC`);
  const catalogOrder = orderColumns(CATALOG_TITLE, "a", true);
  const sellerOrder = orderColumns(SELLER_TITLE, "b", false);

  const catalogBase = [
    Prisma.sql`a."status" = 'APPROVED'`,
    Prisma.sql`(a."companyId" IS NULL OR NOT (a."companyId" = ANY(${visibility.suspendedCompanyIds}::text[])))`,
    ...catalogFilters(query),
  ];
  const sellerBase = sellerExtra && visibility.eligibleCompanyIds.length
    ? [
        Prisma.sql`b."status" = 'APPROVED'`,
        Prisma.sql`b."companyId" = ANY(${visibility.eligibleCompanyIds}::text[])`,
        Prisma.sql`('AFRICA_B2B' = ANY(b."marketplaces") OR cardinality(b."marketplaces") = 0)`,
        ...sellerExtra,
      ]
    : null;

  /** Rows matching any branch: one simple query per branch, UNIONed (see textBranches). */
  const matching = (table: Prisma.Sql, alias: "a" | "b", base: Prisma.Sql[], branches: Prisma.Sql[], columns: Prisma.Sql | null) =>
    Prisma.join(
      branches.map(
        (branch) => Prisma.sql`SELECT ${Prisma.raw(alias)}."id"${columns ? Prisma.sql`, ${columns}` : Prisma.empty} FROM ${table} ${Prisma.raw(alias)} WHERE ${Prisma.join([...base, branch], " AND ")}`,
      ),
      " UNION ",
    );

  // Ordering is only needed when there are more matches than the limit, and it is
  // the expensive part (it reads every match). So: fetch limit + 1 unordered; only
  // if that overflows, fetch again ordered by relevance.
  const select = async (table: Prisma.Sql, alias: "a" | "b", base: Prisma.Sql[], branches: Prisma.Sql[], columns: Prisma.Sql) => {
    if (!branches.length) return [];
    const unordered = await prisma.$queryRaw<Array<{ id: string }>>(
      Prisma.sql`SELECT u."id" AS id FROM (${matching(table, alias, base, branches, null)}) u LIMIT ${limit + 1}`,
    );
    if (unordered.length <= limit) return unordered;
    return prisma.$queryRaw<Array<{ id: string }>>(
      Prisma.sql`SELECT u."id" AS id FROM (${matching(table, alias, base, branches, columns)}) u ORDER BY ${ORDER} LIMIT ${limit}`,
    );
  };
  const [catalog, seller] = await Promise.all([
    select(Prisma.sql`"africa_products"`, "a", catalogBase, textBranches("catalog", variants, companies), catalogOrder),
    sellerBase ? select(Prisma.sql`"b2b_products"`, "b", sellerBase, textBranches("seller", variants, companies), sellerOrder) : Promise.resolve([]),
  ]);
  return [...catalog.map((row) => ({ id: row.id, source: "catalog" as const })), ...seller.map((row) => ({ id: row.id, source: "seller" as const }))];
}

/** Ids per query when loading entries: PostgreSQL allows at most 32,767 bind parameters. */
const ID_CHUNK = 5000;

/** Candidate refs → entries, loaded through the public visibility policy (authoritative). */
async function entriesFor(refs: Array<{ id: string; source: AfricaListingSource }>): Promise<IndexEntry[]> {
  const catalogIds = refs.filter((ref) => ref.source === "catalog").map((ref) => ref.id);
  const sellerIds = refs.filter((ref) => ref.source === "seller").map((ref) => ref.id);
  const chunks: Promise<IndexEntry[]>[] = [];
  for (let i = 0; i < catalogIds.length; i += ID_CHUNK) {
    chunks.push(loadIndexEntries(publicCatalogListingWhere({ id: { in: catalogIds.slice(i, i + ID_CHUNK) } }), null));
  }
  for (let i = 0; i < sellerIds.length; i += ID_CHUNK) {
    chunks.push(loadIndexEntries(null, publicSellerListingWhere({ id: { in: sellerIds.slice(i, i + ID_CHUNK) } })));
  }
  return (await Promise.all(chunks)).flat();
}

// ─── Public operations (same results as the memory engine) ─────────────────

interface Dependencies {
  vocabulary: () => Promise<string[]>;
  /** Candidates per source (defaults to SEARCH_CANDIDATE_LIMIT; overridable for measurements). */
  candidateLimit?: number;
}
const cached: Dependencies = { vocabulary: getVocabulary };
/** Uncached dependencies, for scripts and the parity test (outside a Next.js request). */
export const uncachedDependencies: Dependencies = { vocabulary: loadVocabulary };

export interface SearchOutcome {
  ordered: IndexEntry[];
  fallback: boolean;
  /** True when a source returned the candidate limit (the total is then a lower bound). */
  capped: boolean;
}

export async function searchWithPostgres(query: AfricaCatalogQuery, deps: Dependencies = cached): Promise<SearchOutcome> {
  if (!query.q) return { ordered: [], fallback: false, capped: false };
  const prepared = prepareQuery(query.q);
  const [vocabulary, visibility] = await Promise.all([deps.vocabulary(), loadVisibility()]);
  const plan = buildSearchPlan(prepared, groupVocabulary(vocabulary));
  if (!plan) return { ordered: [], fallback: false, capped: false };
  const limit = deps.candidateLimit ?? SEARCH_CANDIDATE_LIMIT;
  const rankQuery = plan.anyTerm || null;

  const directQuery = plan.direct || null;
  let refs = await findCandidateRefs({ query, variants: plan.variants, rankQuery, directQuery, limit, visibility });
  let result = searchEntries(await entriesFor(refs), query);
  // The ranker's "closest matches" fallback looks at every listing whose title
  // matches any word, so it needs the looser candidate set.
  if (plan.anyTerm && (result.fallback || (!result.ordered.length && prepared.words.length >= 2))) {
    refs = await findCandidateRefs({ query, variants: [[{ tsquery: plan.anyTerm, categoryKeys: [] }]], rankQuery, directQuery, limit, visibility });
    result = searchEntries(await entriesFor(refs), query);
  }
  const perSource = (source: AfricaListingSource) => refs.filter((ref) => ref.source === source).length;
  return { ...result, capped: perSource("catalog") >= limit || perSource("seller") >= limit };
}

export async function suggestWithPostgres(rawQuery: string, scope: AfricaCatalogQuery | null, deps: Dependencies = cached): Promise<SuggestionResult> {
  const empty: SuggestionResult = { query: rawQuery, products: [], categories: [], suppliers: [], phrases: [], totalMatches: 0 };
  const prepared = prepareQuery(rawQuery);
  const [vocabulary, visibility] = await Promise.all([deps.vocabulary(), loadVisibility()]);
  const plan = buildSearchPlan(prepared, groupVocabulary(vocabulary));
  if (!plan) return empty;
  // Suggestions are scoped by category / country only (as the memory engine's buildSuggestions).
  const filters: AfricaCatalogQuery = { ...parseAfricaCatalogQuery({}), category: scope?.category ?? null, country: scope?.country ?? null };
  const limit = deps.candidateLimit ?? SUGGESTION_CANDIDATE_LIMIT;
  const rankQuery = plan.anyTerm || null;
  const directQuery = plan.direct || null;
  let refs = await findCandidateRefs({ query: filters, variants: plan.variants, rankQuery, directQuery, limit, visibility });
  if (!refs.length && plan.anyTerm && prepared.words.length >= 2) {
    refs = await findCandidateRefs({ query: filters, variants: [[{ tsquery: plan.anyTerm, categoryKeys: [] }]], rankQuery, directQuery, limit, visibility });
  }
  return buildSuggestions(await entriesFor(refs), rawQuery, scope);
}

/** Related and same-supplier listings for a product page. */
export async function recommendWithPostgres(
  listing: { id: string; source: AfricaListingSource },
  limit: number,
): Promise<{ related: IndexEntry[]; fromSupplier: IndexEntry[] }> {
  const [current] = await entriesFor([listing]);
  if (!current) return { related: [], fromSupplier: [] };
  const visibility = await loadVisibility();

  // Candidates: a shared title word (or synonym) or the same category — the only
  // ways relatedEntries can reach its minimum score.
  const operands = new Set<string>();
  for (const word of current.titleWords) {
    for (const value of wordOperands(word)) operands.add(value);
    for (const synonym of synonymsOf(word)) for (const value of wordOperands(synonym)) operands.add(value);
  }
  const term: TermPlan = { tsquery: [...operands].join(" | "), categoryKeys: current.categoryKey !== "other" ? [current.categoryKey] : [] };
  const refs = term.tsquery || term.categoryKeys.length
    ? await findCandidateRefs({ query: parseAfricaCatalogQuery({}), variants: [[term]], rankQuery: term.tsquery || null, limit: RELATED_CANDIDATE_LIMIT, visibility })
    : [];
  const supplierRows = current.supplierId
    ? await loadIndexEntries(publicCatalogListingWhere({ companyId: current.supplierId }), publicSellerListingWhere({ companyId: current.supplierId }))
    : [];
  const byKey = new Map<string, IndexEntry>();
  for (const entry of [...(await entriesFor(refs)), ...supplierRows, current]) byKey.set(`${entry.source}:${entry.id}`, entry);
  const pool = [...byKey.values()];

  const fromSupplier = supplierEntries(pool, current, limit);
  const supplierKeys = new Set(fromSupplier.map((entry) => `${entry.source}:${entry.id}`));
  const related = relatedEntries(pool, current, limit + supplierKeys.size)
    .filter((entry) => !supplierKeys.has(`${entry.source}:${entry.id}`))
    .slice(0, limit);
  return { related, fromSupplier };
}
