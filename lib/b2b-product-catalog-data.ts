import { unstable_cache } from "next/cache";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { b2bPostMarketplaceWhere } from "@/lib/africa-seller-products";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import {
  INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES,
  resolveInternationalB2BListingCategory,
} from "@/lib/marketplace-product-categories";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { SELLER_NOT_LOCKED } from "@/lib/company-lock";

const PAGE_SIZE = 36;

const catalogProductSelect = {
  id: true,
  productName: true,
  description: true,
  quality: true,
  categoryId: true,
  price: true,
  quantity: true,
  location: true,
  image: true,
  contact: true,
  email: true,
  isFeatured: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

const getCategoryIndex = unstable_cache(
  async () => {
    const rows = await prisma.b2bProduct.findMany({
      // Posts made only for Africa or Global show on those marketplaces instead.
      where: { status: "APPROVED", ...b2bPostMarketplaceWhere("INTERNATIONAL_B2B"), AND: [SELLER_NOT_LOCKED] },
      select: { id: true, productName: true, description: true, quality: true, categoryId: true },
    });
    const counts = Object.fromEntries(
      INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES.map((name) => [name, 0]),
    );
    const idsByCategory: Record<string, string[]> = Object.fromEntries(
      INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES.map((name) => [name, []]),
    );

    for (const product of rows) {
      const category = resolveInternationalB2BListingCategory(product);
      counts[category] = (counts[category] ?? 0) + 1;
      (idsByCategory[category] ??= []).push(product.id);
    }

    return { counts, idsByCategory, total: rows.length };
  },
  ["b2b-product-catalog-category-index-v1"],
  { revalidate: 60, tags: [HOMEPAGE_CACHE_TAGS.products] },
);

const queryCatalogPage = unstable_cache(
  async (search: string, category: string) => {
    const categoryIndex = await getCategoryIndex();
    const normalizedSearch = search.trim().slice(0, 200);
    const requestedCategory = INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES.find(
      (name) => name.toLowerCase() === category.trim().toLowerCase(),
    );

    const where: Prisma.B2bProductWhereInput = {
      status: "APPROVED",
      AND: [b2bPostMarketplaceWhere("INTERNATIONAL_B2B"), SELLER_NOT_LOCKED],
      ...(requestedCategory
        ? { id: { in: categoryIndex.idsByCategory[requestedCategory] ?? [] } }
        : {}),
      ...(normalizedSearch
        ? {
            OR: [
              { productName: { contains: normalizedSearch, mode: "insensitive" } },
              { description: { contains: normalizedSearch, mode: "insensitive" } },
              { quality: { contains: normalizedSearch, mode: "insensitive" } },
              { location: { contains: normalizedSearch, mode: "insensitive" } },
              { company: { is: { displayName: { contains: normalizedSearch, mode: "insensitive" } } } },
            ],
          }
        : {}),
    };

    const rows = await prisma.b2bProduct.findMany({
      where,
      // Newest first (same order as the load-more API), so new seller posts lead.
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE + 1,
      select: catalogProductSelect,
    });
    const hasMore = rows.length > PAGE_SIZE;
    const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows;

    return {
      products: page.map((product) => ({
        ...product,
        image: getAppwritePreviewUrl(product.image, 640),
        status: "Approved",
        createdAt: product.createdAt.toISOString(),
        updatedAt: product.updatedAt.toISOString(),
      })),
      pagination: {
        hasMore,
        nextCursor: hasMore ? page.at(-1)?.id ?? null : null,
      },
      categoryCounts: categoryIndex.counts,
      categoryTotal: categoryIndex.total,
    };
  },
  ["b2b-product-catalog-page-v2"],
  { revalidate: 30, tags: [HOMEPAGE_CACHE_TAGS.products] },
);

export async function getB2BProductCatalogPage({
  search = "",
  category = "All",
}: {
  search?: string;
  category?: string;
}) {
  try {
    return await queryCatalogPage(search, category);
  } catch (error) {
    console.error("B2B product catalog data failed:", error);
    return {
      products: [],
      pagination: { hasMore: false, nextCursor: null },
      categoryCounts: {},
      categoryTotal: 0,
    };
  }
}
