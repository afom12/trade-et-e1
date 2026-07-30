import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { getBuyerSupplierQuota } from "@/lib/supplier-access";

export async function GET() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const [subscriptions, grants, internationalQuota, localQuota] = await Promise.all([
    prisma.userSubscription.findMany({
      where: {
        userId: session.user.id,
        companyId: null,
        package: { audience: "BUYER" },
        OR: [
          { status: "PENDING" },
          { status: "ACTIVE", endDate: { gte: new Date() } },
        ],
      },
      include: { package: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.supplierAccessGrant.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        company: {
          select: { id: true, displayName: true, legalName: true, businessTrack: true, phone: true, email: true, city: true, region: true },
        },
      },
    }),
    getBuyerSupplierQuota(session.user.id, "INTERNATIONAL_B2B"),
    getBuyerSupplierQuota(session.user.id, "LOCAL_B2B"),
  ]);

  return NextResponse.json({
    subscriptions,
    grants,
    quotas: {
      INTERNATIONAL_B2B: internationalQuota,
      LOCAL_B2B: localQuota,
    },
  });
}
