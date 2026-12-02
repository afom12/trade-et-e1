import { NextResponse } from "next/server";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";

/** Text searches per visitor per window on public product search endpoints. */
export const PUBLIC_SEARCH_RATE_LIMIT = 120;
export const PUBLIC_SEARCH_RATE_WINDOW_MS = 10 * 60 * 1000;

/**
 * Rate limit for public text search (search audit #7). Only requests that
 * carry search text are counted: plain browsing and "load more" stay
 * unlimited, while repeated full-text "contains" scans (the expensive part,
 * and what scrapers repeat) are capped per visitor.
 *
 * Returns a 429 response to send back, or null when the request may proceed.
 */
export async function limitPublicSearch(
  request: Request,
  namespace: string,
  userId?: string | null,
): Promise<NextResponse | null> {
  const rateLimit = await consumeApiRateLimit({
    namespace,
    identity: getRequestIdentity(request, userId),
    limit: PUBLIC_SEARCH_RATE_LIMIT,
    windowMs: PUBLIC_SEARCH_RATE_WINDOW_MS,
  });
  if (rateLimit.allowed) return null;
  return NextResponse.json(
    { error: "Too many searches. Please wait a moment and try again.", code: "RATE_LIMITED" },
    { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
  );
}
