import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyManager } from "@/lib/company-membership";
import { mapBusinessTrackToPackageTrack } from "@/lib/company-access";
import { packageRequestSchema } from "@/lib/validation/package-request";

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = packageRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const { companyId, packageId } = parsed.data;

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can request a package." },
      { status: 403 }
    );
  }

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const track = mapBusinessTrackToPackageTrack(company.businessTrack);
  if (!track) {
    return NextResponse.json({ error: "This company's business track has no package catalog." }, { status: 400 });
  }

  const targetPackage = await prisma.servicePackage.findFirst({
    where: { id: packageId, isActive: true, track, audience: "SELLER" },
  });
  if (!targetPackage) {
    return NextResponse.json({ error: "Selected package is not available for this service." }, { status: 404 });
  }

  const existing = await prisma.userSubscription.findFirst({
    where: { companyId, status: { in: ["ACTIVE", "PENDING"] } },
  });
  if (existing) {
    return NextResponse.json(
      {
        error:
          existing.status === "PENDING"
            ? "A package request for this company is already pending admin approval."
            : "This company already has an active package subscription.",
      },
      { status: 409 }
    );
  }

  // endDate/requestsRemaining are placeholders until admin approval sets the
  // real activation window; PENDING subscriptions grant no access.
  const subscription = await prisma.userSubscription.create({
    data: {
      userId: session.user.id,
      companyId,
      packageId: targetPackage.id,
      status: "PENDING",
      endDate: new Date(Date.now() + targetPackage.durationDays * 24 * 60 * 60 * 1000),
      requestsRemaining: targetPackage.maxRequests,
    },
    include: { package: true },
  });

  return NextResponse.json({
    success: true,
    message: `Package request submitted for ${targetPackage.name}. Our sales team will review and contact you.`,
    subscription,
  });
}
