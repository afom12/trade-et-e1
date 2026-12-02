import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { isListingId, listingReportSchema } from "@/features/africa-trade/policy/listing-report";
import { createListingReport } from "@/features/africa-trade/server/listing-reports";

/**
 * POST /api/africa-trade/listings/:id/report
 * Body: { source: "catalog" | "seller", reason, details? }
 *
 * A signed-in buyer reports a public listing as fraudulent or wrong. One
 * report per account per listing; admins are alerted in-app and review it
 * at /dashboard/reports. Rate limited per account.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  if (!isListingId(id)) {
    return NextResponse.json({ error: "Invalid listing." }, { status: 400 });
  }

  const rateLimit = await consumeApiRateLimit({
    namespace: "africa-listing-report",
    identity: getRequestIdentity(request, session.user.id),
    limit: 20,
    windowMs: 24 * 60 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "You have sent many reports today. Please try again tomorrow.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  const parsed = listingReportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid report." }, { status: 400 });
  }

  try {
    const result = await createListingReport(id, parsed.data, session.user.id);
    if (!result.ok) {
      return NextResponse.json({ error: result.error, code: result.code }, { status: result.status });
    }
    return NextResponse.json({ ok: true, reportId: result.reportId }, { status: 201 });
  } catch (error) {
    console.error("Africa Trade listing report failed:", error);
    return NextResponse.json({ error: "Your report could not be sent. Please try again." }, { status: 500 });
  }
}
