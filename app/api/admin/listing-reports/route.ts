import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/require-admin";
import { listingReportDecisionSchema } from "@/features/africa-trade/policy/listing-report";
import { decideListingReport, listListingReports } from "@/features/africa-trade/server/listing-reports";

const STATUSES = ["OPEN", "ACTION_TAKEN", "DISMISSED", "ALL"] as const;
type StatusFilter = (typeof STATUSES)[number];

/** GET /api/admin/listing-reports?status=OPEN|ACTION_TAKEN|DISMISSED|ALL (admins only). */
export async function GET(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const raw = new URL(request.url).searchParams.get("status") ?? "OPEN";
  const status: StatusFilter = (STATUSES as readonly string[]).includes(raw) ? (raw as StatusFilter) : "OPEN";
  try {
    return NextResponse.json({ reports: await listListingReports(status) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Admin listing reports failed:", error);
    return NextResponse.json({ error: "Reports could not be loaded." }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/listing-reports  { id, status: "ACTION_TAKEN" | "DISMISSED", resolutionNote? }
 * Closes an open report. Taking action on the listing itself (archive,
 * reject, lock the supplier) stays in the existing product and company tools.
 */
export async function PATCH(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const parsed = listingReportDecisionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid decision." }, { status: 400 });
  }
  try {
    const outcome = await decideListingReport(parsed.data.id, parsed.data.status, parsed.data.resolutionNote, authResult.session.user.id);
    if (outcome === "not_found") return NextResponse.json({ error: "Report not found." }, { status: 404 });
    if (outcome === "already_decided") {
      return NextResponse.json({ error: "Another admin already closed this report.", code: "ALREADY_DECIDED" }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin listing report decision failed:", error);
    return NextResponse.json({ error: "The decision could not be saved." }, { status: 500 });
  }
}
