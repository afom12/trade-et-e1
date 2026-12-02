import { NextResponse } from "next/server";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getPageInfo, parseProductPageQuery } from "@/lib/validation/product-query";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { isDemoLegacyId, publicCatalogListingWhere } from "@/features/africa-trade/policy/listing-visibility";

/**
 * GET /api/marketplace/africa/sync — documented public read of approved
 * Africa catalogue rows (docs/api/product-storage-api.md). Kept for existing
 * integrations, but hardened:
 *  - the shared public visibility policy applies (no pending, rejected,
 *    archived or locked rows — even when requested by id);
 *  - the original sample listings are flagged `isSample: true` and their
 *    stored seller name (real-sounding companies that never supplied them)
 *    is blanked;
 *  - only public fields are returned (no internal contact/reference field);
 *  - requests are rate-limited per client;
 *  - search and country filters are combined with AND instead of one
 *    overwriting the other.
 * New code should use the Africa Trade pages / listing service instead.
 */

const publicSelect = {
  id: true,
  legacyId: true,
  title: true,
  description: true,
  category: true,
  price: true,
  currency: true,
  priceUnit: true,
  moq: true,
  country: true,
  countryCode: true,
  flag: true,
  image: true,
  seller: true,
  availability: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AfricaProductSelect;

export async function GET(request: Request) {
  const rateLimit = await consumeApiRateLimit({
    namespace: "africa-sync-read",
    identity: getRequestIdentity(request),
    limit: 120,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  const { searchParams } = new URL(request.url);
  const parsedPage = parseProductPageQuery(searchParams);
  if (!parsedPage.success) {
    return NextResponse.json(
      { error: "Invalid product query", details: parsedPage.error.flatten() },
      { status: 400 },
    );
  }
  const { id: idParam, cursor, limit, search, category, country } = parsedPage.data;

  const and: Prisma.AfricaProductWhereInput[] = [];
  if (idParam) and.push({ id: idParam });
  if (category && category !== "ALL") and.push({ category: { contains: category, mode: "insensitive" } });
  if (country && country !== "ALL" && country !== "All Countries") {
    and.push({ country: { contains: country, mode: "insensitive" } });
  }
  if (search) {
    and.push({
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { seller: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { country: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  try {
    const products = await prisma.africaProduct.findMany({
      where: publicCatalogListingWhere({ AND: and }),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      cursor: cursor && !idParam ? { id: cursor } : undefined,
      skip: cursor && !idParam ? 1 : 0,
      take: idParam ? 1 : limit + 1,
      select: publicSelect,
    });

    const shaped = products.map(({ legacyId, ...product }) => {
      const isSample = isDemoLegacyId(legacyId);
      return { ...product, seller: isSample ? "" : product.seller, isSample };
    });
    const { page, pagination } = getPageInfo(shaped, idParam ? 1 : limit);
    return NextResponse.json(
      {
        products: page,
        total: page.length,
        pagination: idParam ? { limit: 1, hasMore: false, nextCursor: null } : pagination,
        source: "DATABASE",
      },
      { status: 200, headers: { "Cache-Control": "public, max-age=60" } },
    );
  } catch (error) {
    console.error("Africa products query error:", error);
    return NextResponse.json({ error: "Failed to fetch Africa products", source: "DATABASE" }, { status: 500 });
  }
}
