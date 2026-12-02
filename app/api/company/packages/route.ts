import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyMember } from "@/lib/company-membership";
import { mapBusinessTrackToPackageTrack } from "@/lib/company-access";

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get("companyId");
  if (!companyId) {
    return NextResponse.json({ error: "companyId is required." }, { status: 400 });
  }

  const membership = await requireCompanyMember(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden. Not a member of this company." }, { status: 403 });
  }

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const requestedTrack = searchParams.get("track");
  const track = (requestedTrack === "LOCAL_B2B" || requestedTrack === "INTERNATIONAL_B2B")
    ? requestedTrack
    : mapBusinessTrackToPackageTrack(company.businessTrack);

  if (!track) {
    return NextResponse.json({ error: "This company's business track has no package catalog." }, { status: 400 });
  }

  // Ensure initial packages catalog is seeded if table is empty
  const totalPackageCount = await prisma.servicePackage.count();
  if (totalPackageCount === 0) {
    try {
      const res = await fetch(new URL("/api/packages", request.url).toString());
      await res.json().catch(() => ({}));
    } catch {
      // Continue if background auto-seed fetch fails
    }
  }

  const packages = await prisma.servicePackage.findMany({
    where: { isActive: true, track, audience: "SELLER" },
    orderBy: { price: "asc" },
  });

  const currentSubscription = await prisma.userSubscription.findFirst({
    where: {
      companyId,
      OR: [
        { status: "PENDING" },
        { status: "ACTIVE", endDate: { gte: new Date() } },
      ],
      package: { track },
    },
    include: { package: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ track, packages, currentSubscription });
}
