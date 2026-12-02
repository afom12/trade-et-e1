import { NextResponse } from "next/server";
import { listVerifiedCompaniesCompleteFirst } from "@/lib/company-readiness-data";

export async function GET() {
  try {
    // Every verified company, complete profiles first, then featured, then
    // newest (lib/company-readiness-data.ts). A trust badge affects ordering
    // only; it never publishes an unverified company. Contact details are
    // never included.
    const companies = await listVerifiedCompaniesCompleteFirst(30);

    return NextResponse.json(
      { success: true, companies },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch featured suppliers";
    console.error("Error in GET /api/suppliers/featured:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
