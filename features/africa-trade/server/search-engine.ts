import { buildSuggestions, relatedEntries, searchEntries, supplierEntries, type SuggestionResult } from "../lib/index-search";
import type { AfricaCatalogQuery, AfricaListingSource } from "../types";
import { getSearchIndex, type IndexEntry } from "./search-index";
import { recommendWithPostgres, searchWithPostgres, suggestWithPostgres } from "./search-postgres";

/**
 * Chooses the Africa Trade search engine.
 *
 *   AFRICA_SEARCH_ENGINE=postgres (default) — indexed PostgreSQL candidates,
 *     ranked by the TypeScript ranker (server/search-postgres.ts).
 *   AFRICA_SEARCH_ENGINE=memory — the previous engine: every public listing
 *     loaded and cached (server/search-index.ts). Instant rollback switch.
 *
 * If the postgres engine fails (for example the search migrations were not
 * applied), the error is logged and the memory engine answers instead, so
 * search keeps working. Both engines rank with the same code and return the
 * same shapes, so nothing downstream changes.
 */

export type SearchEngineName = "postgres" | "memory";

export function activeSearchEngine(): SearchEngineName {
  return process.env.AFRICA_SEARCH_ENGINE?.trim().toLowerCase() === "memory" ? "memory" : "postgres";
}

async function withFallback<T>(operation: string, postgres: () => Promise<T>, memory: () => Promise<T>): Promise<T> {
  if (activeSearchEngine() === "memory") return memory();
  try {
    return await postgres();
  } catch (error) {
    console.error(`[africa-search] postgres engine failed (${operation}); answering with the memory engine:`, error);
    return memory();
  }
}

/** Ranked matches for a catalogue search (query.q must be set). */
export function searchListingEntries(query: AfricaCatalogQuery): Promise<{ ordered: IndexEntry[]; fallback: boolean }> {
  return withFallback(
    "search",
    async () => {
      const { ordered, fallback } = await searchWithPostgres(query);
      return { ordered, fallback };
    },
    async () => searchEntries(await getSearchIndex(), query),
  );
}

/** Autocomplete suggestions, optionally scoped to the active category / country. */
export function suggestListings(rawQuery: string, scope: AfricaCatalogQuery | null): Promise<SuggestionResult> {
  return withFallback(
    "suggest",
    () => suggestWithPostgres(rawQuery, scope),
    async () => buildSuggestions(await getSearchIndex(), rawQuery, scope),
  );
}

/** Related and same-supplier listings for a product page (never the product itself). */
export function recommendListings(
  listing: { id: string; source: AfricaListingSource },
  limit: number,
): Promise<{ related: IndexEntry[]; fromSupplier: IndexEntry[] }> {
  return withFallback(
    "recommend",
    () => recommendWithPostgres(listing, limit),
    async () => {
      const index = await getSearchIndex();
      const current = index.find((entry) => entry.id === listing.id && entry.source === listing.source);
      if (!current) return { related: [], fromSupplier: [] };
      const fromSupplier = supplierEntries(index, current, limit);
      const supplierKeys = new Set(fromSupplier.map((entry) => `${entry.source}:${entry.id}`));
      const related = relatedEntries(index, current, limit + supplierKeys.size)
        .filter((entry) => !supplierKeys.has(`${entry.source}:${entry.id}`))
        .slice(0, limit);
      return { related, fromSupplier };
    },
  );
}
