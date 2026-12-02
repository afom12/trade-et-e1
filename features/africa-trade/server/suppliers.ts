import { unstable_cache } from "next/cache";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { categoryFromB2bId, categoryFromCatalogText } from "../data/categories";
import { countryName, resolveAfricanCountryCode } from "../data/countries";
import { toSupplierSummary } from "../data/mappers";
import { publicCatalogListingWhere, publicSellerListingWhere } from "../policy/listing-visibility";
import type { AfricaSupplierSummary } from "../types";
import { AFRICA_TRADE_CACHE_TAGS } from "./cache-tags";
import { supplierSelect } from "./listings";

/**
 * Africa Trade supplier directory: companies that are VERIFIED by the
 * platform's own verification flow AND currently have at least one public
 * Africa Trade listing. Names and storefront facts are public for verified
 * companies (same rule as the shared directory, `isPublishedPublic`); phone
 * and email are never included here — see policy/contact-policy.ts.
 */

export interface AfricaSupplierCard extends AfricaSupplierSummary {
  countryName: string;
  tagline: string | null;
  /** Real count of the supplier's live Africa Trade listings. */
  listingCount: number;
  /** Category labels of those live listings (most common first, max 3). */
  categories: string[];
}

export const AFRICA_SUPPLIER_SEARCH_MAX_LENGTH = 80;

function supplierWhere(country: string | null, search: string | null, now: Date): Prisma.CompanyWhereInput {
  return {
    status: "VERIFIED",
    ...(country ? { countryCode: { equals: country, mode: "insensitive" as const } } : {}),
    ...(search ? { displayName: { contains: search, mode: "insensitive" as const } } : {}),
    OR: [
      { africaProducts: { some: publicCatalogListingWhere() } },
      { b2bProducts: { some: publicSellerListingWhere({}, now) } },
    ],
  };
}

function topCategories(labels: string[], max = 3): string[] {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([label]) => label);
}

type SupplierPage = { suppliers: AfricaSupplierCard[]; totalCount: number };

async function querySuppliers(country: string | null, search: string | null, limit: number): Promise<SupplierPage> {
    const now = new Date();
    const where = supplierWhere(country, search, now);
    const [totalCount, companies] = await Promise.all([
      prisma.company.count({ where }),
      prisma.company.findMany({
        where,
        // Admin-featured first (an editorial flag), then newest.
        orderBy: [{ isTrustBadge: "desc" }, { createdAt: "desc" }],
        take: limit,
        select: {
          ...supplierSelect,
          tagline: true,
          africaProducts: { where: publicCatalogListingWhere(), select: { category: true }, take: 50 },
          b2bProducts: { where: publicSellerListingWhere({}, now), select: { categoryId: true }, take: 50 },
          _count: {
            select: {
              africaProducts: { where: publicCatalogListingWhere() },
              b2bProducts: { where: publicSellerListingWhere({}, now) },
            },
          },
        },
      }),
    ]);

    const suppliers = companies.map((company) => {
      const summary = toSupplierSummary(company)!;
      return {
        ...summary,
        countryName: countryName(summary.countryCode),
        tagline: company.tagline?.trim() || null,
        listingCount: company._count.africaProducts + company._count.b2bProducts,
        categories: topCategories([
          ...company.africaProducts.map((row) => categoryFromCatalogText(row.category).label),
          ...company.b2bProducts.map((row) => categoryFromB2bId(row.categoryId).label),
        ]),
      };
    });
    return { suppliers, totalCount };
}

/**
 * Cached for directory browsing only (country filter + page size: a small,
 * fixed set of keys). Searches are never cached: raw search text in a cache
 * key lets anyone fill the data cache with junk entries (search audit #6).
 */
const cachedSuppliers = unstable_cache(
  async (country: string | null, limit: number) => querySuppliers(country, null, limit),
  ["africa-trade-suppliers-v3"],
  { revalidate: 120, tags: [AFRICA_TRADE_CACHE_TAGS.suppliers, AFRICA_TRADE_CACHE_TAGS.listings] },
);

export async function searchAfricaSuppliers(options: { country?: string | null; search?: string | null; limit?: number } = {}) {
  const country = resolveAfricanCountryCode(options.country ?? null);
  const search = options.search?.replace(/\s+/g, " ").trim().slice(0, AFRICA_SUPPLIER_SEARCH_MAX_LENGTH) || null;
  const limit = Math.min(Math.max(options.limit ?? 48, 1), 96);
  return search ? querySuppliers(country, search, limit) : cachedSuppliers(country, limit);
}

export async function listAfricaSuppliers(options: { country?: string | null; limit?: number } = {}) {
  return (await searchAfricaSuppliers(options)).suppliers;
}

/** Number of verified suppliers with live Africa Trade listings. */
export async function countAfricaSuppliers(): Promise<number> {
  return prisma.company.count({ where: supplierWhere(null, null, new Date()) });
}
