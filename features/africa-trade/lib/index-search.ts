import { compareListings } from "../data/mappers";
import type { IndexEntry } from "../server/search-index";
import type { AfricaCatalogQuery, AfricaListingCard } from "../types";
import { normalizeText, prepareQuery, rankDocuments, scoreDocument, tokenize, wordMatch, type PreparedQuery } from "./fuzzy";

/**
 * Pure operations over the Africa Trade search index: filtering, fuzzy
 * catalogue search, autocomplete suggestions and related-product scoring.
 * No I/O — unit-tested in unit/africa-trade-search.test.ts.
 */

const docOf = (entry: IndexEntry) => entry;

/**
 * Final tie-breaker for every ranked list: newest first, then a stable key.
 * Without it, equally scored listings keep whatever order they were loaded in,
 * which differs between the memory and postgres engines (and between runs).
 */
function newestThenKey(a: IndexEntry, b: IndexEntry): number {
  return b.createdAt.localeCompare(a.createdAt) || `${b.source}:${b.id}`.localeCompare(`${a.source}:${a.id}`);
}

/** Applies the same filters as the database path (category, country, availability, verified, supplier, price). */
export function filterEntries(entries: readonly IndexEntry[], query: AfricaCatalogQuery): IndexEntry[] {
  return entries.filter((entry) => {
    if (query.category && entry.categoryKey !== query.category) return false;
    if (query.country && entry.countryCode !== query.country) return false;
    if (query.availability && entry.availability !== query.availability) return false;
    if (query.verifiedOnly && !entry.supplierVerified) return false;
    if (query.supplier && entry.supplierId !== query.supplier) return false;
    if (query.currency) {
      if (entry.currency !== query.currency) return false;
      if (query.minPrice != null && (entry.amountMinor == null || entry.amountMinor < query.minPrice)) return false;
      if (query.maxPrice != null && (entry.amountMinor == null || entry.amountMinor > query.maxPrice)) return false;
    }
    return true;
  });
}

/** Minimal card-shaped view of an entry, so the shared comparator can order by price / name / date. */
function asComparable(entry: IndexEntry): AfricaListingCard {
  return {
    id: entry.id,
    source: entry.source,
    href: entry.href,
    title: entry.title,
    categoryKey: entry.categoryKey,
    categoryLabel: entry.categoryLabel,
    countryCode: entry.countryCode,
    countryName: "",
    image: null,
    price: { display: "", amountMinor: entry.amountMinor, currency: entry.currency, unit: null },
    moq: null,
    availability: entry.availability,
    supplier: null,
    sellerLabel: null,
    isSample: entry.isSample,
    createdAt: entry.createdAt,
  };
}

/**
 * Fuzzy catalogue search. "Relevance" orders by match quality (exact name
 * first); other sorts order the matching set by date, price or name.
 */
export function searchEntries(entries: readonly IndexEntry[], query: AfricaCatalogQuery): { ordered: IndexEntry[]; fallback: boolean } {
  const filtered = filterEntries(entries, query);
  if (!query.q) return { ordered: filtered, fallback: false };
  const prepared = prepareQuery(query.q);
  const { hits, fallback } = rankDocuments(prepared, filtered, docOf);
  if (query.sort === "relevance") {
    // Real listings always rank ahead of sample listings; then by match quality.
    return {
      ordered: hits
        .sort((a, b) => Number(a.item.isSample) - Number(b.item.isSample) || b.score - a.score || newestThenKey(a.item, b.item))
        .map((hit) => hit.item),
      fallback,
    };
  }
  const compare = compareListings(query.sort);
  return {
    ordered: hits
      .map((hit) => hit.item)
      .sort((a, b) => compare(asComparable(a), asComparable(b))),
    fallback,
  };
}

// ─── Autocomplete ─────────────────────────────────────────────────────────

export interface SuggestionResult {
  query: string;
  products: Array<{ id: string; title: string; href: string; thumb: string | null; countryCode: string; categoryKey: string; categoryLabel: string; isSample: boolean }>;
  categories: Array<{ key: string; label: string; count: number }>;
  suppliers: Array<{ id: string; name: string; verified: boolean; count: number }>;
  /** Search phrases taken from real listing titles (e.g. "raw shea butter"). */
  phrases: string[];
  totalMatches: number;
}

function titleCase(phrase: string): string {
  return phrase.replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Two- and three-word phrases from matching titles that contain a matched word, most common first. */
function phrasesFrom(titles: string[], prepared: PreparedQuery, limit: number): string[] {
  const counts = new Map<string, number>();
  for (const title of titles) {
    const words = normalizeText(title).split(" ").filter(Boolean);
    for (let size = 2; size <= 3; size += 1) {
      for (let i = 0; i + size <= words.length; i += 1) {
        const gram = words.slice(i, i + size);
        if (!gram.some((word) => prepared.words.some((q) => wordMatch(q, tokenize(word)[0] ?? word)))) continue;
        // Skip grams containing numbers or codes ("100hp", "df8ee5a5"): not useful search phrases.
        if (gram.some((word) => /\d/.test(word))) continue;
        const phrase = gram.join(" ");
        counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].length - b[0].length || a[0].localeCompare(b[0]))
    .map(([phrase]) => phrase)
    .filter((phrase) => phrase !== prepared.norm)
    .slice(0, limit)
    .map(titleCase);
}

export function buildSuggestions(entries: readonly IndexEntry[], rawQuery: string, scope: AfricaCatalogQuery | null = null): SuggestionResult {
  const prepared = prepareQuery(rawQuery);
  const empty: SuggestionResult = { query: rawQuery, products: [], categories: [], suppliers: [], phrases: [], totalMatches: 0 };
  if (!prepared.words.length) return empty;

  const pool = scope ? filterEntries(entries, { ...scope, q: null }) : [...entries];
  const { hits } = rankDocuments(prepared, pool, docOf);
  const ordered = hits.sort((a, b) => b.score - a.score || Number(a.item.isSample) - Number(b.item.isSample) || newestThenKey(a.item, b.item));

  // Categories: those whose own name matches the query, then those most represented in the hits.
  const categoryCounts = new Map<string, { key: string; label: string; count: number; direct: boolean }>();
  for (const hit of ordered) {
    const current = categoryCounts.get(hit.item.categoryKey) ?? { key: hit.item.categoryKey, label: hit.item.categoryLabel, count: 0, direct: false };
    current.count += 1;
    categoryCounts.set(hit.item.categoryKey, current);
  }
  for (const entry of pool) {
    const current = categoryCounts.get(entry.categoryKey);
    if (current && !current.direct) {
      current.direct = prepared.words.every((word) => entry.categoryWords.some((candidate) => wordMatch(word, candidate)));
    }
  }
  const categories = [...categoryCounts.values()]
    .sort((a, b) => Number(b.direct) - Number(a.direct) || b.count - a.count || a.key.localeCompare(b.key))
    .slice(0, 3)
    .map(({ key, label, count }) => ({ key, label, count }));

  // Suppliers: real supplier companies whose name matches, or who supply the matching products.
  const supplierMap = new Map<string, { id: string; name: string; verified: boolean; count: number; nameMatch: number }>();
  for (const entry of pool) {
    if (!entry.supplierId || !entry.supplierName) continue;
    const nameMatch = scoreDocument(prepared, { titleNorm: normalizeText(entry.supplierName), titleWords: entry.supplierWords, categoryWords: [], supplierWords: [], detailWords: [] });
    const supplies = ordered.some((hit) => hit.item.supplierId === entry.supplierId);
    if (!nameMatch && !supplies) continue;
    const current = supplierMap.get(entry.supplierId) ?? { id: entry.supplierId, name: entry.supplierName, verified: entry.supplierVerified, count: 0, nameMatch };
    if (supplies && ordered.some((hit) => hit.item.id === entry.id)) current.count += 1;
    current.nameMatch = Math.max(current.nameMatch, nameMatch);
    supplierMap.set(entry.supplierId, current);
  }
  const suppliers = [...supplierMap.values()]
    .sort((a, b) => b.nameMatch - a.nameMatch || Number(b.verified) - Number(a.verified) || b.count - a.count || a.id.localeCompare(b.id))
    .slice(0, 3)
    .map(({ id, name, verified, count }) => ({ id, name, verified, count }));

  return {
    query: rawQuery,
    products: ordered.slice(0, 5).map(({ item }) => ({
      id: item.id,
      title: item.title,
      href: item.href,
      thumb: item.thumb,
      countryCode: item.countryCode,
      categoryKey: item.categoryKey,
      categoryLabel: item.categoryLabel,
      isSample: item.isSample,
    })),
    categories,
    suppliers,
    phrases: phrasesFrom(ordered.slice(0, 30).map((hit) => hit.item.title), prepared, 3),
    totalMatches: ordered.length,
  };
}

// ─── Related products ─────────────────────────────────────────────────────

/**
 * Related listings for a product, scored on real signals: shared product-name
 * words (strongest — "Shea Butter" finds other shea butter), same category,
 * same supplier, same country. Listings sharing nothing are never returned.
 */
export function relatedEntries(entries: readonly IndexEntry[], current: IndexEntry, limit = 12): IndexEntry[] {
  const currentWords = new Set(current.titleWords);
  const scored: Array<{ entry: IndexEntry; score: number }> = [];
  for (const entry of entries) {
    if (entry.id === current.id && entry.source === current.source) continue;
    let score = 0;
    let shared = 0;
    for (const word of entry.titleWords) {
      if (currentWords.has(word)) shared += 1;
      else if ([...currentWords].some((other) => wordMatch(other, word)?.kind === "synonym")) shared += 0.8;
    }
    score += shared * 6;
    if (entry.categoryKey === current.categoryKey && current.categoryKey !== "other") score += 4;
    if (entry.supplierId && entry.supplierId === current.supplierId) score += 2;
    if (entry.countryCode && entry.countryCode === current.countryCode) score += 1;
    if (score < 4) continue; // needs at least a category match or a shared name word
    if (entry.isSample && !current.isSample) score -= 0.5;
    scored.push({ entry, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || newestThenKey(a.entry, b.entry))
    .slice(0, limit)
    .map((item) => item.entry);
}

/** Other public listings from the same supplier company, newest first. */
export function supplierEntries(entries: readonly IndexEntry[], current: IndexEntry, limit = 12): IndexEntry[] {
  if (!current.supplierId) return [];
  return entries
    .filter((entry) => entry.supplierId === current.supplierId && !(entry.id === current.id && entry.source === current.source))
    .sort(newestThenKey)
    .slice(0, limit);
}
