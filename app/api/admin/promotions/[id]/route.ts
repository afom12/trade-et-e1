import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const updateData: any = {};
    if (typeof body.badge === "string") updateData.badge = body.badge;
    if (typeof body.badgeBg === "string") updateData.badgeBg = body.badgeBg;
    if (typeof body.title === "string") updateData.title = body.title;
    if (typeof body.highlightText === "string") updateData.highlightText = body.highlightText;
    if (typeof body.subtitle === "string") updateData.subtitle = body.subtitle;
    if (typeof body.image === "string") updateData.image = body.image;
    if (typeof body.videoUrl === "string") updateData.videoUrl = body.videoUrl;
    if (typeof body.shortNavTitle === "string") updateData.shortNavTitle = body.shortNavTitle;
    if (body.priceTag !== undefined) updateData.priceTag = body.priceTag;
    if (body.priceSub !== undefined) updateData.priceSub = body.priceSub;
    if (typeof body.ctaText === "string") updateData.ctaText = body.ctaText;
    if (typeof body.ctaHref === "string") updateData.ctaHref = body.ctaHref;
    if (Array.isArray(body.features)) updateData.featuresJson = body.features;
    else if (Array.isArray(body.featuresJson)) updateData.featuresJson = body.featuresJson;

    if (Array.isArray(body.specs)) updateData.specsJson = body.specs;
    else if (Array.isArray(body.specsJson)) updateData.specsJson = body.specsJson;
    if (typeof body.isFeatured === "boolean") updateData.isFeatured = body.isFeatured;
    if (typeof body.displayOrder === "number") updateData.displayOrder = body.displayOrder;

    const updated = await prisma.promotionalShowcase.update({
      where: { id },
      data: updateData,
    });

    revalidateTag(HOMEPAGE_CACHE_TAGS.promotions, "max");

    return NextResponse.json({ success: true, promotion: updated }, { status: 200 });
  } catch (error) {
    console.error("Error updating promotional showcase:", error);
    return NextResponse.json({ error: "Failed to update promotion" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await prisma.promotionalShowcase.delete({
      where: { id },
    });

    revalidateTag(HOMEPAGE_CACHE_TAGS.promotions, "max");

    return NextResponse.json({ success: true, message: "Promotion deleted" }, { status: 200 });
  } catch (error) {
    console.error("Error deleting promotional showcase:", error);
    return NextResponse.json({ error: "Failed to delete promotion" }, { status: 500 });
  }
}
