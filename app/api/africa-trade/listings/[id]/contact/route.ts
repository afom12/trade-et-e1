import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/require-auth";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { getViewerContact } from "@/features/africa-trade/server/contact";

/**
 * GET /api/africa-trade/listings/:id/contact?source=catalog|seller
 *
 * The viewer-specific contact panel for a listing. Kept out of the cached
 * product page so that page can stay statically cacheable while direct
 * supplier details are released only to authorized viewers (see
 * features/africa-trade/policy/contact-policy.ts). Never cached.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const source = new URL(request.url).searchParams.get("source");
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id) || (source !== "catalog" && source !== "seller")) {
    return NextResponse.json({ error: "Invalid listing." }, { status: 400 });
  }

  const session = await getAuthSession();
  const userId = session?.user?.id ?? null;

  const rateLimit = await consumeApiRateLimit({
    namespace: "africa-listing-contact",
    identity: getRequestIdentity(request, userId),
    limit: 120,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  try {
    const contact = await getViewerContact(id, source, userId);
    if (!contact) {
      return NextResponse.json({ error: "This listing is no longer available." }, { status: 404 });
    }
    return NextResponse.json(contact, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Africa Trade contact lookup failed:", error);
    return NextResponse.json({ error: "Contact options could not be loaded." }, { status: 500 });
  }
}
