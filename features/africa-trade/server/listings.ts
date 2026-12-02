import { unstable_cache } from "next/cache";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  catalogRowToCard,
  catalogRowToDetail,
  compareListings,
  sellerRowToCard,
  sellerRowToDetail,
} from "../data/mappers";
import { AFRICA_CATALOG_MAX_PAGE } from "../lib/catalog-query";
import { excludeSampleListingsWhere, publicCatalogListingWhere, publicSellerListingWhere } from "../policy/listing-visibility";
import { buildCatalogWhere, buildSellerWhere } from "./listing-filters";
import { getSearchIndex } from "./search-index";
import { relatedEntries, searchEntries, supplierEntries } from "../lib/index-search";
import type {
  AfricaCatalogQuery,
  AfricaCatalogResult,
  AfricaListingCard,
  AfricaListingDetail,
  AfricaListingSource,
} from "../types";
import { AFRICA_TRADE_CACHE_TAGS } from "./cache-tags";

/**
 * Africa Trade listing read model.
 *
 * Merges the admin catalogue (AfricaProduct) and seller posts (B2bProduct with
 * a live AFRICA_B2B package) behind one contract. Filtering, counting and
 * ordering all happen in the database; the two sources are merged with the
 * same comparator the database used, so pagination is exact across both.
 *
 * Replaces the old loaders, which loaded up to 500 seller rows into memory,
 * filtered by country in JavaScript, let the country filter overwrite the
 * search filter, and sorted only the current page in the browser.
 */

export const supplierSelect = {
  id: true,
  displayName: true,
  countryCode: true,
  city: true,
  status: true,
  logoUrl: true,
  yearEstablished: true,
  verification: { select: { reviewedAt: true } },
} satisfies Prisma.CompanySelect;

const catalogCardSelect = {
  id: true,
  legacyId: true,
  title: true,
  price: true,
  priceAmount: true,
  currency: true,
  priceUnit: true,
  category: true,
  country: true,
  countryCode: true,
  image: true,
  seller: true,
  moq: true,
  availability: true,
  createdAt: true,
  company: { select: supplierSelect },
} satisfies Prisma.AfricaProductSelect;

const catalogDetailSelect = {
  ...catalogCardSelect,
  description: true,
  images: true,
  priceTiers: true,
  leadTimeDays: true,
  supplyCapacity: true,
  packaging: true,
  hsCode: true,
  incoterms: true,
  loadingPort: true,
  samplesAvailable: true,
  certifications: true,
} satisfies Prisma.AfricaProductSelect;

const sellerCardSelect = {
  id: true,
  productName: true,
  price: true,
  priceAmount: true,
  categoryId: true,
  quantity: true,
  image: true,
  createdAt: true,
  company: { select: supplierSelect },
} satisfies Prisma.B2bProductSelect;

const sellerDetailSelect = {
  ...sellerCardSelect,
  description: true,
  quality: true,
  images: true,
  paymentTerm: true,
  destination: true,
} satisfies Prisma.B2bProductSelect;

const newestFirst = [{ createdAt: "desc" as const }, { id: "desc" as const }];

async function runCatalogSearch(query: AfricaCatalogQuery): Promise<AfricaCatalogResult> {
  const catalogWhere = buildCatalogWhere(query);
  const sellerWhere = buildSellerWhere(query);

  const [catalogCount, sellerCount] = await Promise.all([
    prisma.africaProduct.count({ where: catalogWhere }),
    sellerWhere ? prisma.b2bProduct.count({ where: sellerWhere }) : Promise.resolve(0),
  ]);

  const totalCount = catalogCount + sellerCount;
  const lastPage = Math.max(1, Math.min(AFRICA_CATALOG_MAX_PAGE, Math.ceil(totalCount / query.pageSize)));
  const page = Math.min(query.page, lastPage);
  const windowEnd = page * query.pageSize;

  // Relevance / newest: each source is already ordered (newest first) in the
  // database exactly as compareListings orders it, so the top `windowEnd` of
  // each source is enough to produce the merged page. Price and name orders are computed here (currency is read from each row;
  // JS and database collations differ), so they read the browsable window.
  const take = query.sort === "price_asc" || query.sort === "price_desc" || query.sort === "name"
    ? AFRICA_CATALOG_MAX_PAGE * query.pageSize
    : windowEnd;

  const [catalogRows, sellerRows] = await Promise.all([
    catalogCount
      ? prisma.africaProduct.findMany({ where: catalogWhere, orderBy: newestFirst, take, select: catalogCardSelect })
      : Promise.resolve([]),
    sellerWhere && sellerCount
      ? prisma.b2bProduct.findMany({ where: sellerWhere, orderBy: newestFirst, take, select: sellerCardSelect })
      : Promise.resolve([]),
  ]);

  const merged: AfricaListingCard[] = [
    ...sellerRows.map((row) => sellerRowToCard(row)),
    ...catalogRows.map((row) => catalogRowToCard(row)),
  ].sort(compareListings(query.sort));

  return {
    listings: merged.slice((page - 1) * query.pageSize, windowEnd),
    totalCount,
    page,
    pageSize: query.pageSize,
    totalPages: lastPage,
    clamped: page !== query.page,
  };
}

/**
 * Filter-only browsing (no free-text search) is cached for 60 s under the
 * Africa Trade tag. Free-text searches are not cached: putting raw search
 * text into cache keys let anyone fill the data cache (audit S3).
 */
const cachedBrowse = unstable_cache(
  async (serialized: string) => runCatalogSearch(JSON.parse(serialized) as AfricaCatalogQuery),
  ["africa-trade-browse-v2"],
  { revalidate: 60, tags: [AFRICA_TRADE_CACHE_TAGS.listings] },
);

/** Full cards for index hits, in the given order (one query per source). */
export async function getCardsByRefs(refs: Array<{ id: string; source: AfricaListingSource }>): Promise<AfricaListingCard[]> {
  const catalogIds = refs.filter((ref) => ref.source === "catalog").map((ref) => ref.id);
  const sellerIds = refs.filter((ref) => ref.source === "seller").map((ref) => ref.id);
  const [catalogRows, sellerRows] = await Promise.all([
    catalogIds.length
      ? prisma.africaProduct.findMany({ where: publicCatalogListingWhere({ id: { in: catalogIds } }), select: catalogCardSelect })
      : Promise.resolve([]),
    sellerIds.length
      ? prisma.b2bProduct.findMany({ where: publicSellerListingWhere({ id: { in: sellerIds } }), select: sellerCardSelect })
      : Promise.resolve([]),
  ]);
  const byKey = new Map<string, AfricaListingCard>();
  for (const row of catalogRows) byKey.set(`catalog:${row.id}`, catalogRowToCard(row));
  for (const row of sellerRows) byKey.set(`seller:${row.id}`, sellerRowToCard(row));
  // A listing that stopped being public between index refreshes is simply skipped.
  return refs.map((ref) => byKey.get(`${ref.source}:${ref.id}`)).filter((card): card is AfricaListingCard => Boolean(card));
}

/**
 * Text search: typo-tolerant ranking over the cached search index (see
 * server/search-index.ts and lib/index-search.ts), then only the requested
 * page is loaded in full. No raw search text ever enters a cache key.
 */
async function runFuzzySearch(query: AfricaCatalogQuery): Promise<AfricaCatalogResult> {
  const index = await getSearchIndex();
  const { ordered, fallback } = searchEntries(index, query);
  const totalCount = ordered.length;
  const lastPage = Math.max(1, Math.min(AFRICA_CATALOG_MAX_PAGE, Math.ceil(totalCount / query.pageSize)));
  const page = Math.min(query.page, lastPage);
  const slice = ordered.slice((page - 1) * query.pageSize, page * query.pageSize);
  const listings = await getCardsByRefs(slice.map((entry) => ({ id: entry.id, source: entry.source })));
  return { listings, totalCount, page, pageSize: query.pageSize, totalPages: lastPage, clamped: page !== query.page, fallback };
}

export async function searchAfricaListings(query: AfricaCatalogQuery): Promise<AfricaCatalogResult> {
  // The presentation-only "view" never reaches the query or the cache key.
  const { view: _view, ...dataQuery } = query;
  void _view;
  if (dataQuery.q) return runFuzzySearch(dataQuery);
  return cachedBrowse(JSON.stringify(dataQuery));
}

const cachedDetail = unstable_cache(
  async (id: string): Promise<AfricaListingDetail | null> => {
    const catalog = await prisma.africaProduct.findFirst({
      where: publicCatalogListingWhere({ id }),
      select: catalogDetailSelect,
    });
    if (catalog) return catalogRowToDetail(catalog);

    const seller = await prisma.b2bProduct.findFirst({
      where: publicSellerListingWhere({ id }),
      select: sellerDetailSelect,
    });
    return seller ? sellerRowToDetail(seller) : null;
  },
  ["africa-trade-listing-detail-v2"],
  { revalidate: 60, tags: [AFRICA_TRADE_CACHE_TAGS.listings] },
);

/** A publicly visible listing (either source), or null — never a pending, rejected, archived or demo row. */
export async function getAfricaListing(id: string): Promise<AfricaListingDetail | null> {
  if (!id || id.length > 64 || !/^[A-Za-z0-9_-]+$/.test(id)) return null;
  return cachedDetail(id);
}

/**
 * Recommendations for a product page, from the search index:
 *  - related: shared product-name words, same category, supplier, country;
 *  - fromSupplier: other live listings by the same supplier company.
 * Never includes the product itself; empty lists when nothing is related.
 */
export async function getListingRecommendations(
  listing: Pick<AfricaListingDetail, "id" | "source">,
  limit = 12,
): Promise<{ related: AfricaListingCard[]; fromSupplier: AfricaListingCard[] }> {
  const index = await getSearchIndex();
  const current = index.find((entry) => entry.id === listing.id && entry.source === listing.source);
  if (!current) return { related: [], fromSupplier: [] };
  const fromSupplierEntries = supplierEntries(index, current, limit);
  const supplierKeys = new Set(fromSupplierEntries.map((entry) => `${entry.source}:${entry.id}`));
  // Keep the two rows distinct: supplier listings appear only in their own row.
  const relatedEntriesList = relatedEntries(index, current, limit + supplierKeys.size)
    .filter((entry) => !supplierKeys.has(`${entry.source}:${entry.id}`))
    .slice(0, limit);
  const [related, fromSupplier] = await Promise.all([
    getCardsByRefs(relatedEntriesList.map((entry) => ({ id: entry.id, source: entry.source }))),
    getCardsByRefs(fromSupplierEntries.map((entry) => ({ id: entry.id, source: entry.source }))),
  ]);
  return { related, fromSupplier };
}

/** Owning company + its private contact fields, for the server-side contact policy only. Never cached or serialized whole. */
export async function getListingOwner(id: string, source: AfricaListingSource) {
  const companySelect = { id: true, displayName: true, phone: true, email: true, status: true } as const;
  if (source === "catalog") {
    const row = await prisma.africaProduct.findFirst({
      where: publicCatalogListingWhere({ id }),
      select: { id: true, title: true, company: { select: companySelect } },
    });
    return row ? { listingId: row.id, title: row.title, company: row.company } : null;
  }
  const row = await prisma.b2bProduct.findFirst({
    where: publicSellerListingWhere({ id }),
    select: { id: true, productName: true, company: { select: companySelect } },
  });
  return row ? { listingId: row.id, title: row.productName, company: row.company } : null;
}

/** Ids + update times of every public listing except sample listings, for the sitemap. Bounded. */
export async function listPublicListingIdsForSitemap(limit = 5000) {
  const [catalog, seller] = await Promise.all([
    prisma.africaProduct.findMany({
      where: publicCatalogListingWhere(excludeSampleListingsWhere),
      orderBy: newestFirst,
      take: limit,
      select: { id: true, updatedAt: true },
    }),
    prisma.b2bProduct.findMany({
      where: publicSellerListingWhere(),
      orderBy: newestFirst,
      take: limit,
      select: { id: true, updatedAt: true },
    }),
  ]);
  return [...seller, ...catalog].slice(0, limit);
}
