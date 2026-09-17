import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Forward the request URL so server components and layouts can read the
 * original pathname and query string.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("x-url", request.url);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
