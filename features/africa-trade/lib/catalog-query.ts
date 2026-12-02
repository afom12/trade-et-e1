import { z } from "zod";
import { getAfricaCategory } from "../data/categories";
import { resolveAfricanCountryCode } from "../data/countries";
import { isSupportedCurrency, filterAmountToMinor } from "./money";
import { tokenize } from "./fuzzy";

/** True when the text still has a searchable word after normalising (not only punctuation or stop words). */
export function hasSearchableText(text: string): boolean {
  return tokenize(text).length > 0;
}
import type { AfricaAvailability, AfricaCatalogQuery, AfricaSort } from "../types";

/**
 * Parses untrusted catalogue URL parameters into a safe query.
 *
 * Never throws: an invalid value is dropped (treated as "no filter") instead
 * of producing a 500 or a NaN offset, which is what `parseInt(page)` used to
 * do (audit M2). Pages are clamped to a browsable window so deep offsets
 * cannot be used to make the database scan far past what anyone reads.
 */

/** Products per group: the first screen shows one group; "Load more" adds one at a time. */
export const AFRICA_CATALOG_PAGE_SIZE = 12;
/**
 * The catalogue page renders `?page=N` as the first N groups (so a shared or
 * refreshed "loaded more" URL shows the same products). Capped so one request
 * never renders an excessive list; past this, use search and filters.
 */
export const AFRICA_CATALOG_MAX_LOADED_GROUPS = 8;
/** Deepest browsable page; past this, refine the search. 100 × 24 = 2,400 listings. */
export const AFRICA_CATALOG_MAX_PAGE = 100;
export const AFRICA_SEARCH_MAX_LENGTH = 100;

const SORTS: readonly AfricaSort[] = ["relevance", "newest", "price_asc", "price_desc", "name"];
const AVAILABILITIES: readonly AfricaAvailability[] = ["IN_STOCK", "MADE_TO_ORDER", "SEASONAL", "OUT_OF_STOCK"];

type RawParams = Record<string, string | string[] | undefined> | URLSearchParams;

function read(params: RawParams, key: string): string | null {
  const value = params instanceof URLSearchParams ? params.get(key) : params[key];
  const first = Array.isArray(value) ? value[0] : value;
  if (typeof first !== "string") return null;
  const trimmed = first.trim();
  return trimmed.length ? trimmed : null;
}

const pageSchema = z.coerce.number().int().min(1);

export function parseAfricaCatalogQuery(params: RawParams): AfricaCatalogQuery {
  const rawQ = read(params, "q");
  // Collapse whitespace and cap length; the value is only ever used as a
  // Prisma `contains` parameter, never interpolated into SQL.
  const cappedQ = rawQ ? rawQ.replace(/\s+/g, " ").slice(0, AFRICA_SEARCH_MAX_LENGTH) : null;
  // A query with nothing searchable left ("!!!", "the", "and") is treated as
  // browsing instead of a search that can only return "0 products".
  const q = cappedQ && hasSearchableText(cappedQ) ? cappedQ : null;

  const categoryKey = read(params, "category");
  const category = getAfricaCategory(categoryKey)?.key ?? null;

  const country = resolveAfricanCountryCode(read(params, "country"));

  const availabilityRaw = read(params, "availability")?.toUpperCase() ?? null;
  const availability = AVAILABILITIES.includes(availabilityRaw as AfricaAvailability)
    ? (availabilityRaw as AfricaAvailability)
    : null;

  const sortRaw = read(params, "sort");
  const sort = SORTS.includes(sortRaw as AfricaSort) ? (sortRaw as AfricaSort) : "relevance";

  const currencyRaw = read(params, "currency")?.toUpperCase() ?? null;
  const currency = isSupportedCurrency(currencyRaw) ? currencyRaw : null;
  // Amounts in different currencies are never compared, so price bounds only
  // apply when a currency is chosen.
  let minPrice = currency ? filterAmountToMinor(read(params, "minPrice")) : null;
  let maxPrice = currency ? filterAmountToMinor(read(params, "maxPrice")) : null;
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const verifiedRaw = read(params, "verified");
  const verifiedOnly = verifiedRaw === "1" || verifiedRaw === "true";

  const pageParsed = pageSchema.safeParse(read(params, "page") ?? "1");
  const page = pageParsed.success ? Math.min(pageParsed.data, AFRICA_CATALOG_MAX_PAGE) : 1;

  const view = read(params, "view") === "list" ? ("list" as const) : ("grid" as const);
  // Company ids are cuid-like; anything else is ignored rather than queried.
  const supplierRaw = read(params, "supplier");
  const supplier = supplierRaw && /^[A-Za-z0-9_-]{6,64}$/.test(supplierRaw) ? supplierRaw : null;

  return {
    view,
    q,
    category,
    country,
    availability,
    verifiedOnly,
    supplier,
    currency,
    minPrice,
    maxPrice,
    sort,
    page,
    pageSize: AFRICA_CATALOG_PAGE_SIZE,
  };
}

/** True when any filter (not just sort/page) narrows the catalogue. */
export function hasActiveFilters(query: AfricaCatalogQuery): boolean {
  return Boolean(
    query.q ||
      query.category ||
      query.country ||
      query.availability ||
      query.verifiedOnly ||
      query.supplier ||
      query.currency ||
      query.minPrice != null ||
      query.maxPrice != null,
  );
}

/**
 * Builds a catalogue URL from a query plus overrides. Defaults are omitted so
 * URLs stay short and canonical; any filter change resets to page 1 unless a
 * page is given explicitly.
 */
export function buildAfricaCatalogHref(
  query: AfricaCatalogQuery,
  overrides: Partial<AfricaCatalogQuery> = {},
  basePath = "/marketplace/africa/products",
): string {
  const next = { ...query, ...overrides };
  if (!("page" in overrides)) next.page = 1;
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.country) params.set("country", next.country);
  if (next.availability) params.set("availability", next.availability.toLowerCase());
  if (next.verifiedOnly) params.set("verified", "1");
  if (next.supplier) params.set("supplier", next.supplier);
  if (next.currency) params.set("currency", next.currency);
  if (next.currency && next.minPrice != null) params.set("minPrice", String(next.minPrice / 100));
  if (next.currency && next.maxPrice != null) params.set("maxPrice", String(next.maxPrice / 100));
  if (next.sort !== "relevance") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  if (next.view === "list") params.set("view", "list");
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}
