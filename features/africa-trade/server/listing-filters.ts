import type { Prisma } from "@/app/generated/prisma/client";
import { AFRICA_TRADE_CATEGORIES, getAfricaCategory } from "../data/categories";
import { countryName } from "../data/countries";
import { excludeSampleListingsWhere, publicCatalogListingWhere, publicSellerListingWhere } from "../policy/listing-visibility";
import type { AfricaCatalogQuery } from "../types";

/**
 * Pure Prisma `where` builders for the Africa Trade catalogue. No client
 * import, so they are unit-tested directly (unit/africa-trade-listing-filters.test.ts).
 *
 * Every filter is its own AND clause, so the country filter can no longer
 * replace the search filter (audit H3: both used to assign `where.OR`).
 */

const ALL_CATALOG_ALIASES = AFRICA_TRADE_CATEGORIES.filter((category) => category.key !== "other").flatMap(
  (category) => category.aliases,
);
const ALL_KNOWN_B2B_IDS = AFRICA_TRADE_CATEGORIES.filter((category) => category.key !== "other").flatMap(
  (category) => category.b2bCategoryIds,
);

const insensitive = "insensitive" as const;

/** Filters for the admin catalogue (AfricaProduct). */
export function buildCatalogWhere(query: AfricaCatalogQuery): Prisma.AfricaProductWhereInput {
  const and: Prisma.AfricaProductWhereInput[] = [];

  if (query.q) {
    and.push({
      OR: [
        { title: { contains: query.q, mode: insensitive } },
        { description: { contains: query.q, mode: insensitive } },
        // Sample listings never show their stored seller name, so it must not match searches either.
        { AND: [{ seller: { contains: query.q, mode: insensitive } }, excludeSampleListingsWhere] },
        { company: { is: { displayName: { contains: query.q, mode: insensitive } } } },
      ],
    });
  }

  const category = getAfricaCategory(query.category);
  if (category) {
    and.push(
      category.key === "other"
        ? { NOT: { OR: ALL_CATALOG_ALIASES.map((alias) => ({ category: { equals: alias, mode: insensitive } })) } }
        : { OR: category.aliases.map((alias) => ({ category: { equals: alias, mode: insensitive } })) },
    );
  }

  if (query.country) {
    and.push({
      OR: [
        { countryCode: { equals: query.country, mode: insensitive } },
        { country: { equals: countryName(query.country), mode: insensitive } },
      ],
    });
  }

  if (query.availability) and.push({ availability: query.availability });
  if (query.verifiedOnly) and.push({ company: { is: { status: "VERIFIED" } } });
  if (query.supplier) and.push({ companyId: query.supplier });

  if (query.currency) {
    and.push({
      OR: [
        { currency: query.currency },
        // Legacy rows: no currency column, but the code written in the price text.
        { currency: null, price: { contains: query.currency, mode: insensitive } },
      ],
    });
    if (query.minPrice != null) and.push({ priceAmount: { gte: query.minPrice / 100 } });
    if (query.maxPrice != null) and.push({ priceAmount: { lte: query.maxPrice / 100 } });
  }

  return publicCatalogListingWhere(and.length ? { AND: and } : {});
}

/** Filters for seller posts (B2bProduct), or null when the query cannot match any seller post. */
export function buildSellerWhere(query: AfricaCatalogQuery, now = new Date()): Prisma.B2bProductWhereInput | null {
  // Seller posts do not record availability; they cannot satisfy that filter.
  if (query.availability) return null;

  const and: Prisma.B2bProductWhereInput[] = [];

  if (query.q) {
    and.push({
      OR: [
        { productName: { contains: query.q, mode: insensitive } },
        { description: { contains: query.q, mode: insensitive } },
        { company: { is: { displayName: { contains: query.q, mode: insensitive } } } },
      ],
    });
  }

  const category = getAfricaCategory(query.category);
  if (category) {
    and.push(
      category.key === "other"
        ? { OR: [{ categoryId: null }, { categoryId: { notIn: ALL_KNOWN_B2B_IDS } }] }
        : { categoryId: { in: [...category.b2bCategoryIds] } },
    );
  }

  if (query.country) and.push({ company: { is: { countryCode: { equals: query.country, mode: insensitive } } } });
  if (query.verifiedOnly) and.push({ company: { is: { status: "VERIFIED" } } });
  if (query.supplier) and.push({ companyId: query.supplier });

  if (query.currency) {
    and.push({ price: { contains: query.currency, mode: insensitive } });
    if (query.minPrice != null) and.push({ priceAmount: { gte: query.minPrice / 100 } });
    if (query.maxPrice != null) and.push({ priceAmount: { lte: query.maxPrice / 100 } });
  }

  return publicSellerListingWhere(and.length ? { AND: and } : {}, now);
}
