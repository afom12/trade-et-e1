import { unstable_cache } from "next/cache";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getMarketplaceProductUrl } from "@/lib/marketplace-product-url";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { categoryFromB2bId, categoryFromCatalogText } from "../data/categories";
import { resolveAfricanCountryCode } from "../data/countries";
import { buildPrice, safeImageUrl } from "../data/mappers";
import { normalizeText, tokenize } from "../lib/fuzzy";
import { isDemoLegacyId, publicCatalogListingWhere, publicSellerListingWhere } from "../policy/listing-visibility";
import type { AfricaAvailability, AfricaListingSource } from "../types";
import { AFRICA_TRADE_CACHE_TAGS } from "./cache-tags";

/**
 * Search entries: the compact, pre-tokenised form of a PUBLIC Africa Trade
 * listing that the ranker (lib/fuzzy.ts, lib/index-search.ts) works on. Holds
 * only what search, filtering and suggestions need — no full descriptions, no
 * contact data.
 *
 * Both search engines build entries with the SAME mapping below, so they rank
 * identically:
 *  - "postgres" (default, server/search-postgres.ts): PostgreSQL finds a
 *    bounded set of candidates, then only those rows are loaded as entries;
 *  - "memory" (fallback, AFRICA_SEARCH_ENGINE=memory): every public listing is
 *    loaded and cached for 60 s. Not cached past ~2 MB (Next.js data cache
 *    limit), so it does not scale past a few thousand listings.
 */

export interface IndexEntry {
  id: string;
  source: AfricaListingSource;
  href: string;
  title: string;
  titleNorm: string;
  titleWords: string[];
  categoryKey: string;
  categoryLabel: string;
  categoryWords: string[];
  supplierId: string | null;
  supplierName: string | null;
  supplierVerified: boolean;
  supplierWords: string[];
  detailWords: string[];
  countryCode: string;
  availability: AfricaAvailability | null;
  currency: string | null;
  amountMinor: number | null;
  /** Small thumbnail for suggestions. */
  thumb: string | null;
  isSample: boolean;
  createdAt: string;
}

/** Description words kept per listing (both engines; lifting it is a separate, deliberate change). */
export const DETAIL_WORD_LIMIT = 40;

function detailWords(...parts: Array<string | null | undefined>): string[] {
  return [...new Set(parts.flatMap((part) => tokenize(part)))].slice(0, DETAIL_WORD_LIMIT);
}

function thumbnail(image: string | null | undefined): string | null {
  const safe = safeImageUrl(image);
  return safe ? getAppwritePreviewUrl(safe, 96, 70) : null;
}

const supplierSelect = { select: { id: true, displayName: true, status: true, countryCode: true } } as const;

export const catalogEntrySelect = {
  id: true, legacyId: true, title: true, description: true, category: true, country: true, countryCode: true,
  price: true, priceAmount: true, currency: true, priceUnit: true, seller: true, availability: true,
  image: true, packaging: true, hsCode: true, createdAt: true, company: supplierSelect,
} satisfies Prisma.AfricaProductSelect;

export const sellerEntrySelect = {
  id: true, productName: true, description: true, quality: true, categoryId: true, price: true,
  priceAmount: true, image: true, createdAt: true, company: supplierSelect,
} satisfies Prisma.B2bProductSelect;

type CatalogEntryRow = Prisma.AfricaProductGetPayload<{ select: typeof catalogEntrySelect }>;
type SellerEntryRow = Prisma.B2bProductGetPayload<{ select: typeof sellerEntrySelect }>;

export function catalogRowToEntry(row: CatalogEntryRow): IndexEntry {
  const category = categoryFromCatalogText(row.category);
  const isSample = isDemoLegacyId(row.legacyId) && !row.company;
  const price = buildPrice({ text: row.price, amount: row.priceAmount, currency: row.currency, unit: row.priceUnit });
  // Sample rows never expose or match their stored (real-sounding) seller name.
  const supplierName = row.company?.displayName ?? (isSample ? null : row.seller?.trim() || null);
  return {
    id: row.id,
    source: "catalog",
    href: getMarketplaceProductUrl("africa", row.id),
    title: row.title,
    titleNorm: normalizeText(row.title),
    titleWords: tokenize(row.title),
    categoryKey: category.key,
    categoryLabel: category.label,
    categoryWords: tokenize(`${category.label} ${row.category}`),
    supplierId: row.company?.id ?? null,
    supplierName,
    supplierVerified: row.company?.status === "VERIFIED",
    supplierWords: tokenize(supplierName),
    detailWords: detailWords(row.description, row.packaging, row.hsCode),
    countryCode: resolveAfricanCountryCode(row.countryCode) ?? resolveAfricanCountryCode(row.country) ?? row.countryCode.toLowerCase(),
    availability: (row.availability as AfricaAvailability | null) ?? null,
    currency: price.currency,
    amountMinor: price.amountMinor,
    thumb: thumbnail(row.image),
    isSample,
    createdAt: row.createdAt.toISOString(),
  };
}

export function sellerRowToEntry(row: SellerEntryRow): IndexEntry {
  const category = categoryFromB2bId(row.categoryId);
  const price = buildPrice({ text: row.price, amount: row.priceAmount });
  const supplierName = row.company?.displayName ?? null;
  return {
    id: row.id,
    source: "seller",
    href: getMarketplaceProductUrl("africa", row.id),
    title: row.productName,
    titleNorm: normalizeText(row.productName),
    titleWords: tokenize(row.productName),
    categoryKey: category.key,
    categoryLabel: category.label,
    categoryWords: tokenize(category.label),
    supplierId: row.company?.id ?? null,
    supplierName,
    supplierVerified: row.company?.status === "VERIFIED",
    supplierWords: tokenize(supplierName),
    detailWords: detailWords(row.description, row.quality),
    countryCode: (row.company?.countryCode ?? "").toLowerCase(),
    availability: null,
    currency: price.currency,
    amountMinor: price.amountMinor,
    thumb: thumbnail(row.image),
    isSample: false,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Loads entries for listings matching the given filters, which callers build
 * from the public visibility policy (publicCatalogListingWhere /
 * publicSellerListingWhere), so a hidden listing can never become an entry.
 * `null` skips that source.
 */
export async function loadIndexEntries(
  catalogWhere: Prisma.AfricaProductWhereInput | null,
  sellerWhere: Prisma.B2bProductWhereInput | null,
): Promise<IndexEntry[]> {
  const [catalog, seller] = await Promise.all([
    catalogWhere ? prisma.africaProduct.findMany({ where: catalogWhere, select: catalogEntrySelect }) : Promise.resolve([]),
    sellerWhere ? prisma.b2bProduct.findMany({ where: sellerWhere, select: sellerEntrySelect }) : Promise.resolve([]),
  ]);
  return [...catalog.map(catalogRowToEntry), ...seller.map(sellerRowToEntry)];
}

/** Every public listing as an entry (uncached). Used by the "memory" engine and the parity test. */
export async function buildSearchIndex(): Promise<IndexEntry[]> {
  return loadIndexEntries(publicCatalogListingWhere(), publicSellerListingWhere({}, new Date()));
}

/** The "memory" engine's index: every public listing, cached 60 s, refreshed when listings change. */
export const getSearchIndex = unstable_cache(buildSearchIndex, ["africa-trade-search-index-v1"], {
  revalidate: 60,
  tags: [AFRICA_TRADE_CACHE_TAGS.listings],
});
