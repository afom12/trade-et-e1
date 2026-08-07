import { z } from "zod";

export const productPageQuerySchema = z.object({
  id: z.string().trim().min(1).max(128).optional(),
  cursor: z.string().trim().min(1).max(128).optional(),
  limit: z.coerce.number().int().min(1).max(40).default(30),
  search: z.string().trim().max(200).optional(),
  category: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
});

export function parseProductPageQuery(searchParams: URLSearchParams) {
  return productPageQuerySchema.safeParse({
    id: searchParams.get("id") || undefined,
    cursor: searchParams.get("cursor") || undefined,
    limit: searchParams.get("limit") || undefined,
    search: searchParams.get("search") || searchParams.get("q") || undefined,
    category: searchParams.get("category") || undefined,
    city: searchParams.get("city") || undefined,
    country: searchParams.get("country") || undefined,
  });
}

export function getPageInfo<T extends { id: string }>(rows: T[], limit: number) {
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    page,
    pagination: {
      limit,
      hasMore,
      nextCursor: hasMore ? page.at(-1)?.id ?? null : null,
    },
  };
}

export function getPublicProductCacheHeaders(query: {
  id?: string;
  cursor?: string;
  search?: string;
  category?: string;
  city?: string;
  country?: string;
}) {
  const isBrowseFirstPage =
    !query.id &&
    !query.cursor &&
    !query.search &&
    !query.category &&
    !query.city &&
    !query.country;

  return isBrowseFirstPage
    ? { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" }
    : { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=60" };
}
