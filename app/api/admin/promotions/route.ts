import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Promotions publish to the homepage: platform admins only.
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const promotions = await prisma.promotionalShowcase.findMany({
      orderBy: { displayOrder: "asc" },
    });

    return NextResponse.json({ success: true, promotions }, { status: 200 });
  } catch (error) {
    console.error("Error fetching admin promotional showcases:", error);
    return NextResponse.json({ error: "Failed to fetch promotions" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    // Promotions publish to the homepage: platform admins only.
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await req.json();
    const {
      badge,
      badgeBg,
      title,
      highlightText,
      subtitle,
      image,
      videoUrl,
      shortNavTitle,
      priceTag,
      priceSub,
      ctaText,
      ctaHref,
      features,
      specs,
      isFeatured,
      displayOrder,
    } = body;

    if (!title || !image || !videoUrl) {
      return NextResponse.json({ error: "Title, image, and videoUrl are required." }, { status: 400 });
    }

    const created = await prisma.promotionalShowcase.create({
      data: {
        badge: badge || "FEATURED PROMOTION",
        badgeBg: badgeBg || "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        title,
        highlightText: highlightText || "",
        subtitle: subtitle || "",
        image,
        videoUrl,
        shortNavTitle: shortNavTitle || title.slice(0, 20),
        priceTag: priceTag || null,
        priceSub: priceSub || null,
        ctaText: ctaText || "Explore Catalog",
        ctaHref: ctaHref || "/marketplace/b2b",
        featuresJson: features || [],
        specsJson: specs || [],
        isFeatured: isFeatured ?? true,
        displayOrder: typeof displayOrder === "number" ? displayOrder : 0,
      },
    });

    revalidateTag(HOMEPAGE_CACHE_TAGS.promotions, "max");

    return NextResponse.json({ success: true, promotion: created }, { status: 201 });
  } catch (error) {
    console.error("Error creating promotional showcase:", error);
    return NextResponse.json({ error: "Failed to create promotion" }, { status: 500 });
  }
}
