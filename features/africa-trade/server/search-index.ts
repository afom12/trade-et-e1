import { unstable_cache } from "next/cache";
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
 * Compact search index of every PUBLIC Africa Trade listing (same visibility
 * policy as the pages). Holds only what search, filtering and suggestions
 * need — no descriptions in full, no contact data. Built from two light
 * queries, cached for 60 s and invalidated with the listing tag, so a search
 * never re-reads the catalogue; only the matched page is then loaded in full.
 *
 * Scaling note: this is comfortable up to tens of thousands of listings. Past
 * that, move ranking into PostgreSQL with the pg_trgm extension (a migration).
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

const DETAIL_WORD_LIMIT = 40;

function detailWords(...parts: Array<string | null | undefined>): string[] {
  return [...new Set(parts.flatMap((part) => tokenize(part)))].slice(0, DETAIL_WORD_LIMIT);
}

function thumbnail(image: string | null | undefined): string | null {
  const safe = safeImageUrl(image);
  return safe ? getAppwritePreviewUrl(safe, 96, 70) : null;
}

async function buildIndex(): Promise<IndexEntry[]> {
  const now = new Date();
  const supplier = { select: { id: true, displayName: true, status: true, countryCode: true } } as const;
  const [catalog, seller] = await Promise.all([
    prisma.africaProduct.findMany({
      where: publicCatalogListingWhere(),
      select: {
        id: true, legacyId: true, title: true, description: true, category: true, country: true, countryCode: true,
        price: true, priceAmount: true, currency: true, priceUnit: true, seller: true, availability: true,
        image: true, packaging: true, hsCode: true, createdAt: true, company: supplier,
      },
    }),
    prisma.b2bProduct.findMany({
      where: publicSellerListingWhere({}, now),
      select: {
        id: true, productName: true, description: true, quality: true, categoryId: true, price: true,
        priceAmount: true, image: true, createdAt: true, company: supplier,
      },
    }),
  ]);

  const entries: IndexEntry[] = [];
  for (const row of catalog) {
    const category = categoryFromCatalogText(row.category);
    const isSample = isDemoLegacyId(row.legacyId) && !row.company;
    const price = buildPrice({ text: row.price, amount: row.priceAmount, currency: row.currency, unit: row.priceUnit });
    // Sample rows never expose or match their stored (real-sounding) seller name.
    const supplierName = row.company?.displayName ?? (isSample ? null : row.seller?.trim() || null);
    entries.push({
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
    });
  }
  for (const row of seller) {
    const category = categoryFromB2bId(row.categoryId);
    const price = buildPrice({ text: row.price, amount: row.priceAmount });
    const supplierName = row.company?.displayName ?? null;
    entries.push({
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
    });
  }
  return entries;
}

export const getSearchIndex = unstable_cache(buildIndex, ["africa-trade-search-index-v1"], {
  revalidate: 60,
  tags: [AFRICA_TRADE_CACHE_TAGS.listings],
});
