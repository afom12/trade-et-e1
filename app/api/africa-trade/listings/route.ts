import { NextResponse } from "next/server";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { AFRICA_CATALOG_PAGE_SIZE, parseAfricaCatalogQuery } from "@/features/africa-trade/lib/catalog-query";
import { searchAfricaListings } from "@/features/africa-trade/server/listings";

/**
 * GET /api/africa-trade/listings?<catalogue filters>&page=N
 *
 * One page of public Africa Trade listings for the catalogue's "Load more"
 * button. Accepts exactly the catalogue's URL parameters (validated by the
 * same parser), returns stable, non-overlapping pages ordered the same way
 * as the server-rendered catalogue.
 */
export async function GET(request: Request) {
  const rateLimit = await consumeApiRateLimit({
    namespace: "africa-listings-page",
    identity: getRequestIdentity(request),
    limit: 240,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  try {
    const query = { ...parseAfricaCatalogQuery(new URL(request.url).searchParams), pageSize: AFRICA_CATALOG_PAGE_SIZE };
    const result = await searchAfricaListings(query);
    return NextResponse.json(
      {
        listings: result.clamped ? [] : result.listings,
        page: result.page,
        pageSize: result.pageSize,
        totalCount: result.totalCount,
        totalPages: result.totalPages,
      },
      { headers: { "Cache-Control": "private, max-age=30" } },
    );
  } catch (error) {
    console.error("Africa Trade listings page failed:", error);
    return NextResponse.json({ error: "More products could not be loaded." }, { status: 500 });
  }
}
