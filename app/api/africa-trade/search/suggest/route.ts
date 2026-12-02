import { NextResponse } from "next/server";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { AFRICA_SEARCH_MAX_LENGTH, parseAfricaCatalogQuery } from "@/features/africa-trade/lib/catalog-query";
import { buildSuggestions } from "@/features/africa-trade/lib/index-search";
import { getSearchIndex } from "@/features/africa-trade/server/search-index";

/**
 * GET /api/africa-trade/search/suggest?q=…[&category=…&country=…]
 *
 * Autocomplete for Africa Trade search: matching products, categories,
 * supplier companies and phrases taken from real listing titles. Built from
 * the cached public search index, so only publicly visible listings (and no
 * private supplier data) can ever appear. Optional category / country keep
 * suggestions consistent with the filters the buyer already applied.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").replace(/\s+/g, " ").trim().slice(0, AFRICA_SEARCH_MAX_LENGTH);
  if (q.length < 2) {
    return NextResponse.json({ query: q, products: [], categories: [], suppliers: [], phrases: [], totalMatches: 0 });
  }

  const rateLimit = await consumeApiRateLimit({
    namespace: "africa-search-suggest",
    identity: getRequestIdentity(request),
    limit: 300,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many searches. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  try {
    const scope = parseAfricaCatalogQuery(searchParams);
    const hasScope = Boolean(scope.category || scope.country);
    const index = await getSearchIndex();
    const suggestions = buildSuggestions(index, q, hasScope ? scope : null);
    return NextResponse.json(suggestions, { headers: { "Cache-Control": "public, max-age=30" } });
  } catch (error) {
    console.error("Africa Trade suggestions failed:", error);
    return NextResponse.json({ error: "Suggestions are unavailable right now." }, { status: 500 });
  }
}
