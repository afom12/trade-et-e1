import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { summarizeNewPkgSubscriptions } from "@/lib/admin-package-stats";

export async function GET() {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const [
      totalUsers,
      totalLeads,
      totalB2bProducts,
      totalLocalProducts,
      totalAfricaProducts,
      activeSubscriptions,
      pendingSubscriptions,
      recentB2bProducts,
      recentLocalProducts,
      recentAfricaProducts,
      newPkgRows,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.lead.count(),
      prisma.b2bProduct.count(),
      prisma.localProduct.count(),
      prisma.africaProduct.count(),
      prisma.userSubscription.findMany({
        where: { status: "ACTIVE" },
        include: { package: true },
      }),
      prisma.userSubscription.count({ where: { status: "PENDING" } }),
      prisma.b2bProduct.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, productName: true, price: true, currency: true, categoryId: true, quantity: true, createdAt: true },
      }),
      prisma.localProduct.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, title: true, price: true, currency: true, category: true, moq: true, createdAt: true },
      }),
      prisma.africaProduct.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, title: true, price: true, category: true, createdAt: true },
      }),
      prisma.newPkgSubscription.findMany({
        where: {
          OR: [
            { status: "ACTIVE", OR: [{ endDate: null }, { endDate: { gt: new Date() } }] },
            { status: "PENDING", paymentMethod: "MANUAL" },
          ],
        },
        select: {
          status: true,
          startDate: true,
          endDate: true,
          marketplaces: true,
          paymentMethod: true,
          price: true,
          paidAmount: true,
          currency: true,
          paymentVoidedAt: true,
        },
      }),
    ]);

    const packageManager = summarizeNewPkgSubscriptions(newPkgRows);

    const totalActiveRevenue = activeSubscriptions.reduce(
      (sum, sub) => sum + Number(sub.package.price),
      0
    );

    const revenueByTrack: Record<string, { count: number; revenue: number }> = {
      INTERNATIONAL_B2B: { count: 0, revenue: 0 },
      LOCAL_B2B: { count: 0, revenue: 0 },
    };
    for (const sub of activeSubscriptions) {
      const bucket = revenueByTrack[sub.package.track];
      if (bucket) {
        bucket.count += 1;
        bucket.revenue += Number(sub.package.price);
      }
    }

    const recentProducts = [
      ...recentB2bProducts.map((p) => ({
        id: p.id,
        name: p.productName,
        price: p.price ? `${p.price} ${p.currency}` : "—",
        category: `Category #${p.categoryId ?? "-"}`,
        quantity: p.quantity ?? "-",
        createdAt: p.createdAt,
        source: "b2b" as const,
      })),
      ...recentLocalProducts.map((p) => ({
        id: p.id,
        name: p.title,
        price: `${p.price} ${p.currency}`,
        category: p.category,
        quantity: p.moq ?? "-",
        createdAt: p.createdAt,
        source: "local" as const,
      })),
      ...recentAfricaProducts.map((p) => ({
        id: p.id,
        name: p.title,
        price: p.price,
        category: p.category,
        quantity: "-",
        createdAt: p.createdAt,
        source: "africa" as const,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return NextResponse.json({
      totalUsers,
      totalLeads,
      totalProducts: totalB2bProducts + totalLocalProducts + totalAfricaProducts,
      packages: {
        // Both package systems; each keeps its own revenue figures below.
        activeCount: activeSubscriptions.length + packageManager.activeCount,
        pendingCount: pendingSubscriptions + packageManager.pendingReviewCount,
        // Legacy service packages, valued at their catalog list price in ETB.
        totalActiveRevenue,
        byTrack: revenueByTrack,
        legacyActiveCount: activeSubscriptions.length,
        packageManager,
      },
      recentProducts,
    });
  } catch (error: unknown) {
    console.error("Fetch admin dashboard stats failed:", error);
    return NextResponse.json({ error: "Failed to load dashboard stats." }, { status: 500 });
  }
}
