import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { mapBusinessTrackToPackageTrack } from "@/lib/company-access";
import type { BusinessTrack } from "@/app/generated/prisma/client";

// GET ?userId=X            -> that buyer's active buyer subscriptions + current grants
// GET ?userId=X&search=foo -> candidate companies (matching search) not yet granted to that buyer
// GET (no params)          -> buyers who currently hold an ACTIVE buyer subscription
export async function GET(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  const search = searchParams.get("search");

  if (!userId) {
    const buyerSubs = await prisma.userSubscription.findMany({
      where: {
        status: "ACTIVE",
        endDate: { gte: new Date() },
        companyId: null,
        package: { audience: "BUYER", buyerCanUnlockSupplierContacts: true, isActive: true },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        package: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    const grantCounts = await prisma.supplierAccessGrant.groupBy({
      by: ["userId"],
      _count: true,
      where: { userId: { in: buyerSubs.map((s) => s.userId) } },
    });
    const countMap = new Map(grantCounts.map((g) => [g.userId, g._count]));

    return NextResponse.json({
      buyers: buyerSubs.map((s) => ({
        userId: s.userId,
        userName: s.user.name,
        userEmail: s.user.email,
        package: s.package,
        subscriptionId: s.id,
        quota: s.package.maxRequests,
        used: countMap.get(s.userId) ?? 0,
      })),
    });
  }

  const buyerSubs = await prisma.userSubscription.findMany({
    where: {
      userId,
      status: "ACTIVE",
      endDate: { gte: new Date() },
      companyId: null,
      package: { audience: "BUYER", buyerCanUnlockSupplierContacts: true, isActive: true },
    },
    include: { package: true },
  });

  const grants = await prisma.supplierAccessGrant.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      company: { select: { id: true, displayName: true, legalName: true, businessTrack: true, phone: true, email: true } },
    },
  });

  if (search) {
    const grantedCompanyIds = grants.map((g) => g.companyId);
    const eligibleTracks: BusinessTrack[] = buyerSubs.map((s) =>
      s.package.track === "INTERNATIONAL_B2B" ? "international_b2b" : "local_ecommerce"
    );

    const candidates = eligibleTracks.length
      ? await prisma.company.findMany({
          where: {
            id: { notIn: grantedCompanyIds },
            businessTrack: { in: eligibleTracks },
            displayName: { contains: search, mode: "insensitive" },
          },
          select: { id: true, displayName: true, legalName: true, businessTrack: true, status: true },
          take: 20,
        })
      : [];

    return NextResponse.json({ candidates });
  }

  return NextResponse.json({
    subscriptions: buyerSubs.map((s) => ({
      id: s.id,
      track: s.package.track,
      packageName: s.package.name,
      quota: s.package.maxRequests,
      used: grants.filter((g) => mapBusinessTrackToPackageTrack(g.company.businessTrack) === s.package.track).length,
    })),
    grants,
  });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const userId = body?.userId as string | undefined;
  const companyId = body?.companyId as string | undefined;
  if (!userId || !companyId) {
    return NextResponse.json({ error: "userId and companyId are required." }, { status: 400 });
  }

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }
  const companyTrack = mapBusinessTrackToPackageTrack(company.businessTrack);
  if (!companyTrack) {
    return NextResponse.json({ error: "This company's track doesn't have a supplier-access package." }, { status: 400 });
  }

  const subscription = await prisma.userSubscription.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      endDate: { gte: new Date() },
      companyId: null,
      package: {
        audience: "BUYER",
        track: companyTrack,
        buyerCanUnlockSupplierContacts: true,
        isActive: true,
      },
    },
    include: { package: true },
  });
  if (!subscription) {
    return NextResponse.json({ error: "This buyer has no active package for this service." }, { status: 403 });
  }

  const usedCount = await prisma.supplierAccessGrant.count({
    where: { userId, company: { businessTrack: company.businessTrack } },
  });
  if (usedCount >= subscription.package.maxRequests) {
    return NextResponse.json({ error: "This buyer has used their full supplier quota for this package." }, { status: 409 });
  }

  const existing = await prisma.supplierAccessGrant.findUnique({
    where: { userId_companyId: { userId, companyId } },
  });
  if (existing) {
    return NextResponse.json({ error: "This supplier is already granted to this buyer." }, { status: 409 });
  }

  const grant = await prisma.supplierAccessGrant.create({
    data: { userId, companyId, grantedByUserId: session.user.id },
    include: { company: { select: { id: true, displayName: true, legalName: true, businessTrack: true } } },
  });

  return NextResponse.json({ grant }, { status: 201 });
}

export async function DELETE(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  await prisma.supplierAccessGrant.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ success: true });
}
