import { NextResponse } from "next/server";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { checkRestore, recordPostUsage, withPostingLock } from "@/lib/marketplace-posting-access";

const patchAdSchema = z.object({
  id: z.string().min(1, "Ad ID is required"),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  price: z.string().trim().min(1).optional(),
  condition: z.string().trim().optional(),
  contact: z.string().trim().min(9).max(25).optional(),
  status: z.enum(["APPROVED", "PENDING", "ARCHIVED"]).optional(),
  images: z.array(z.string().url()).min(1).max(10).optional(),
  district: z.string().trim().nullable().optional(),
  city: z.string().trim().optional(),
  region: z.string().trim().optional(),
});

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;

  const { session } = authResult;
  const userId = session.user.id;

  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status")?.toUpperCase();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") || "12", 10)));
  const skip = (page - 1) * limit;

  try {
    const whereClause: Record<string, unknown> = {
      userId,
    };

    if (statusParam && statusParam !== "ALL") {
      whereClause.status = statusParam;
    }

    const [ads, totalMatching, totalActive, totalPending, totalArchived] = await Promise.all([
      prisma.localProduct.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          slug: true,
          title: true,
          price: true,
          category: true,
          subcategory: true,
          condition: true,
          city: true,
          district: true,
          region: true,
          image: true,
          images: true,
          contact: true,
          sellerName: true,
          status: true,
          viewCount: true,
          expiresAt: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { leads: true },
          },
        },
      }),
      prisma.localProduct.count({ where: whereClause }),
      prisma.localProduct.count({ where: { userId, status: "APPROVED" } }),
      prisma.localProduct.count({ where: { userId, status: "PENDING" } }),
      prisma.localProduct.count({ where: { userId, status: "ARCHIVED" } }),
    ]);

    return NextResponse.json({
      ads: ads.map((ad) => ({
        ...ad,
        inquiriesCount: ad._count.leads,
      })),
      pagination: {
        page,
        limit,
        total: totalMatching,
        totalPages: Math.ceil(totalMatching / limit),
      },
      counts: {
        all: totalActive + totalPending + totalArchived,
        active: totalActive,
        pending: totalPending,
        archived: totalArchived,
      },
    });
  } catch (error) {
    console.error("Error fetching user ads:", error);
    return NextResponse.json(
      { error: "Failed to load your ads." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;

  const { session } = authResult;
  const userId = session.user.id;

  try {
    const json = await request.json();
    const parsed = patchAdSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { id, ...updates } = parsed.data;

    // Verify ownership
    const existing = await prisma.localProduct.findUnique({
      where: { id },
      select: { userId: true, track: true, status: true, companyId: true },
    });

    if (!existing || existing.userId !== userId) {
      return NextResponse.json(
        { error: "Ad not found or you do not have permission to modify it." },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = { ...updates };

    if (updates.price) {
      updateData.priceAmount = parsePriceAmount(updates.price);
    }

    if (updates.images && updates.images.length > 0) {
      updateData.image = updates.images[0];
    }

    // Republishing an archived retail ad uses a Local Market post, so it needs
    // an active package with a free slot, checked under the same lock as posting.
    const reactivatesRetailAd =
      existing.track === "B2C_RETAIL" &&
      existing.status === "ARCHIVED" &&
      (updates.status === "APPROVED" || updates.status === "PENDING");

    if (reactivatesRetailAd) {
      const companyId = existing.companyId;
      if (!companyId) {
        return NextResponse.json(
          { error: "An active Local Market package is required to republish this ad.", code: "PACKAGE_REQUIRED" },
          { status: 403 }
        );
      }
      const result = await withPostingLock(companyId, "LOCAL_SHOP", async (tx) => {
        const { blocked, usesSlot } = await checkRestore(tx, companyId, "LOCAL_SHOP", id);
        if (blocked) return { blocked: blocked.message, code: blocked.code } as const;
        if (usesSlot) {
          await recordPostUsage(tx, {
            companyId, marketplace: "LOCAL_SHOP", productType: "LOCAL", productId: id, action: "RESTORE", userId,
          });
        }
        return { ad: await tx.localProduct.update({ where: { id }, data: updateData }) } as const;
      });
      if (!result.ad) {
        return NextResponse.json({ error: result.blocked, code: result.code }, { status: 403 });
      }
      return NextResponse.json({ success: true, ad: result.ad });
    }

    const updated = await prisma.localProduct.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, ad: updated });
  } catch (error) {
    console.error("Error updating ad:", error);
    return NextResponse.json({ error: "Failed to update ad." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;

  const { session } = authResult;
  const userId = session.user.id;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Ad ID is required." }, { status: 400 });
  }

  try {
    const existing = await prisma.localProduct.findUnique({
      where: { id },
      select: { userId: true },
    });

    if (!existing || existing.userId !== userId) {
      return NextResponse.json(
        { error: "Ad not found or you do not have permission to delete it." },
        { status: 404 }
      );
    }

    // Soft-archive to preserve data per project safety rules
    await prisma.localProduct.update({
      where: { id },
      data: { status: "ARCHIVED" },
    });

    return NextResponse.json({ success: true, message: "Ad archived successfully." });
  } catch (error) {
    console.error("Error archiving ad:", error);
    return NextResponse.json({ error: "Failed to archive ad." }, { status: 500 });
  }
}
