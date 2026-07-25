import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";

export async function GET() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const [subscriptions, grants] = await Promise.all([
    prisma.userSubscription.findMany({
      where: { userId: session.user.id, companyId: null, package: { audience: "BUYER" }, status: { in: ["ACTIVE", "PENDING"] } },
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
  ]);

  return NextResponse.json({ subscriptions, grants });
}
