import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      where: {
        // A trust badge affects ordering only; it must never publish an
        // unverified company in a customer-facing supplier list.
        status: "VERIFIED",
      },
      select: {
        id: true,
        displayName: true,
        legalName: true,
        businessTrack: true,
        city: true,
        region: true,
        countryCode: true,
        status: true,
        isTrustBadge: true,
        createdAt: true,
      },
      orderBy: [
        { isTrustBadge: "desc" },
        { createdAt: "desc" },
      ],
      take: 30,
    });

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
