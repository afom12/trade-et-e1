import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { Prisma } from "@prisma/client";

export const AFRICA_CATALOG_CACHE_TAGS = {
  products: "africa-catalog-products",
} as const;

export interface AfricaCatalogFilters {
  q?: string;
  category?: string;
  country?: string;
  page?: number;
  limit?: number;
}

export const getAfricaProductCatalogData = async (filters: AfricaCatalogFilters) => {
  const { q, category, country, page = 1, limit = 24 } = filters;
  const skip = (page - 1) * limit;

  // Since we might have many combinations, we use a custom cache key
  const cacheKey = `africa-catalog-v1-${q || "all"}-${category || "all"}-${country || "all"}-${page}-${limit}`;

  const fetcher = unstable_cache(
    async () => {
      const where: any = {
        status: "APPROVED",
      };

      if (q && q.trim() !== "") {
        where.title = {
          contains: q.trim(),
          mode: "insensitive",
        };
      }

      if (category && category !== "All") {
        where.category = category;
      }

      if (country && country !== "All Countries") {
        where.country = country;
      }

      const [totalCount, rawProducts] = await Promise.all([
        prisma.africaProduct.count({ where }),
        prisma.africaProduct.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
          select: {
            id: true,
            title: true,
            category: true,
            price: true,
            priceAmount: true,
            country: true,
            countryCode: true,
            flag: true,
            image: true,
            seller: true,
          },
        }),
      ]);

      const products = rawProducts.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        price: p.price,
        numericPrice: p.priceAmount ? Number(p.priceAmount) : 1200,
        country: p.country,
        countryCode: p.countryCode,
        flag: p.flag,
        image: getAppwritePreviewUrl(p.image, 500),
        seller: p.seller,
        verified: true,
        rating: 4.8,
        reviews: 12 + (p.title.charCodeAt(0) % 30),
      }));

      return {
        products,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: page,
        hasMore: skip + limit < totalCount,
      };
    },
    [cacheKey],
    {
      tags: [AFRICA_CATALOG_CACHE_TAGS.products],
      revalidate: 60, 
    }
  );

  return fetcher();
};
