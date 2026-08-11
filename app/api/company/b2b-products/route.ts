import { NextResponse } from "next/server";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { isAdminUser } from "@/lib/require-admin";
import { requireCompanyMember, requireCompanyManager } from "@/lib/company-membership";
import { FREE_TIER_LISTING_CAP, getCompanyAccessLevel } from "@/lib/company-access";
import { ACTIVE_LISTING_STATUSES, isListingStatus } from "@/lib/listing-options";
import { parsePriceAmount } from "@/lib/parse-price-amount";

/** `legacyId` is a BigInt, which JSON.stringify cannot serialize. */
function serialize<T extends { legacyId?: bigint | null }>(product: T) {
  return { ...product, legacyId: product.legacyId?.toString() ?? null };
}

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

  const q = searchParams.get("q")?.trim() ?? "";
  const statusParam = searchParams.get("status")?.toUpperCase() ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize")) || 12));

  const where: Prisma.B2bProductWhereInput = { companyId };
  if (isListingStatus(statusParam)) {
    where.status = statusParam;
  }
  if (q) {
    where.OR = [
      { productName: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  // This route is exclusively for B2bProduct (International B2B track)
  // listings, regardless of the company's own native businessTrack — a
  // company can hold packages for both tracks (see lib/company-access.ts).
  const [products, total, statusGroups, access] = await Promise.all([
    prisma.b2bProduct.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.b2bProduct.count({ where }),
    prisma.b2bProduct.groupBy({ by: ["status"], where: { companyId }, _count: true }),
    getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B"),
  ]);

  const counts = statusGroups.reduce<Record<string, number>>((acc, group) => {
    acc[group.status] = group._count;
    return acc;
  }, {});
  const activeUsed = ACTIVE_LISTING_STATUSES.reduce((sum, status) => sum + (counts[status] ?? 0), 0);

  return NextResponse.json({
    products: products.map(serialize),
    total,
    page,
    pageSize,
    counts,
    quota: {
      used: activeUsed,
      max: access?.maxListings ?? FREE_TIER_LISTING_CAP,
      packageName: access?.packageName ?? null,
      hasActiveSubscription: access?.hasActiveSubscription ?? false,
      entitlements: access
        ? {
            featuredListings: access.isFeaturedEligible,
            verifiedBadgeEligible: access.isVerifiedBadgeEligible,
            leadAccess: access.hasLeadAccess,
            analyticsAccess: access.hasAnalyticsAccess,
            prioritySupport: access.hasPrioritySupport,
            marketplaceVisibility: access.hasMarketplaceVisibility,
            sellerCanPostProducts: access.canPostProducts,
            sellerCanMessage: access.canMessage,
            sellerCanViewProfiles: access.canViewCompanyProfiles,
            sellerCanReceiveInquiries: access.canReceiveInquiries,
            sellerCanRespondDemands: access.canRespondToDemands,
            companyProfileVisibility: access.hasCompanyProfileVisibility,
            maxTeamMembers: access.maxTeamMembers,
          }
        : null,
    },
  });
}

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const companyId = body?.companyId;
  if (!companyId || typeof companyId !== "string") {
    return NextResponse.json({ error: "companyId is required." }, { status: 400 });
  }
  if (!body.productName || !body.contact) {
    return NextResponse.json({ error: "Product name and contact phone are required." }, { status: 400 });
  }

  const isAdmin = isAdminUser(session.user as { id: string; role?: string | null });
  const membership = isAdmin ? null : await requireCompanyManager(session.user.id, companyId);
  if (!isAdmin && !membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can create listings." },
      { status: 403 }
    );
  }

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const activeCount = await prisma.b2bProduct.count({
    where: { companyId, status: { in: ["APPROVED", "PENDING"] } },
  });
  const access = await getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B");
  if (!access.hasActiveSubscription) {
    return NextResponse.json(
      { error: "Posting products requires an active service package subscription. Please subscribe to an International B2B package." },
      { status: 403 }
    );
  }
  if (!access.canPostProducts) {
    return NextResponse.json(
      { error: "Your package does not include product posting.", code: "PRODUCT_POSTING_REQUIRED" },
      { status: 403 }
    );
  }
  if (!access.hasMarketplaceVisibility) {
    return NextResponse.json(
      { error: "Your current package does not include International B2B marketplace visibility." },
      { status: 403 }
    );
  }
  if (activeCount >= access.maxListings) {
    return NextResponse.json(
      { error: "You have reached your package's listing limit." },
      { status: 403 }
    );
  }

  const created = await prisma.b2bProduct.create({
    data: {
      productName: String(body.productName).trim(),
      description: body.description || null,
      quality: body.quality || "Standard",
      transaction: "SELLER_LISTING",
      categoryId: body.categoryId ? Number(body.categoryId) : 1,
      price: body.price || "",
      priceAmount: parsePriceAmount(body.price),
      quantity: body.quantity || "1 container",
      destination: body.destination || "Djibouti Port",
      location: body.location || "Addis Ababa, Ethiopia",
      image: body.image || null,
      paymentTerm: body.paymentTerm || "LC / Escrow",
      contact: String(body.contact).trim(),
      email: body.email || company.email || null,
      isFeatured: false,
      packageTier: access.isFeaturedEligible ? "GOLD" : "FREE",
      status: "PENDING",
      userId: session.user.id,
      companyId,
    },
  });

  return NextResponse.json({ product: serialize(created) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const { id, companyId, action } = body || {};
  if (!id || !companyId) {
    return NextResponse.json({ error: "id and companyId are required." }, { status: 400 });
  }

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Only a company owner or admin can edit listings." }, { status: 403 });
  }

  const existing = await prisma.b2bProduct.findUnique({ where: { id } });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Listing not found for this company." }, { status: 404 });
  }

  // ── Archive: reversible take-down. Frees a slot against the listing cap. ──
  if (action === "archive") {
    if (existing.status === "ARCHIVED") {
      return NextResponse.json({ error: "This listing is already archived." }, { status: 400 });
    }
    const archived = await prisma.b2bProduct.update({
      where: { id },
      data: { status: "ARCHIVED" },
    });
    return NextResponse.json({ product: serialize(archived) });
  }

  // ── Restore: back into the review queue, so it must fit the cap again. ──
  if (action === "restore") {
    if (existing.status !== "ARCHIVED") {
      return NextResponse.json({ error: "Only archived listings can be restored." }, { status: 400 });
    }

    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }

    const activeCount = await prisma.b2bProduct.count({
      where: { companyId, status: { in: [...ACTIVE_LISTING_STATUSES] } },
    });
    // Fixed to INTERNATIONAL_B2B — this route is exclusively for B2bProduct
    // listings, independent of the company's own native businessTrack.
    const access = await getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B");
    if (!access.canPostProducts) {
      return NextResponse.json(
        { error: "Your package does not include product posting.", code: "PRODUCT_POSTING_REQUIRED" },
        { status: 403 }
      );
    }
    if (!access.hasMarketplaceVisibility) {
      return NextResponse.json(
        { error: "Your current package does not include International B2B marketplace visibility." },
        { status: 403 }
      );
    }
    if (activeCount >= access.maxListings) {
      return NextResponse.json(
        {
          error: access.hasActiveSubscription
            ? "You have reached your package's listing limit. Archive another listing first."
            : `Free accounts are limited to ${FREE_TIER_LISTING_CAP} active listings. Archive another listing or request a package.`,
        },
        { status: 403 }
      );
    }

    const restored = await prisma.b2bProduct.update({
      where: { id },
      data: { status: "PENDING" },
    });
    return NextResponse.json({ product: serialize(restored) });
  }

  // Fixed to INTERNATIONAL_B2B — this route is exclusively for B2bProduct
  // listings, independent of the company's own native businessTrack.
  const access = await getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B");
  if (!access.canPostProducts) {
    return NextResponse.json(
      {
        error: "Editing listings requires an active International B2B package with marketplace visibility.",
        code: "PACKAGE_ACCESS_REQUIRED",
      },
      { status: 403 }
    );
  }

  const {
    productName, description, quality, price, currency, quantity, contact, email,
    categoryId, destination, location, paymentTerm, image,
  } = body;

  const updated = await prisma.b2bProduct.update({
    where: { id },
    data: {
      ...(productName && { productName: String(productName).trim() }),
      ...(description !== undefined && { description }),
      ...(quality !== undefined && { quality }),
      ...(price !== undefined && { price, priceAmount: parsePriceAmount(price) }),
      ...(currency !== undefined && { currency }),
      ...(quantity !== undefined && { quantity }),
      ...(contact && { contact: String(contact).trim() }),
      ...(email !== undefined && { email }),
      ...(categoryId && { categoryId: Number(categoryId) }),
      ...(destination !== undefined && { destination }),
      ...(location !== undefined && { location }),
      ...(paymentTerm !== undefined && { paymentTerm }),
      ...(image !== undefined && { image }),
      // Edits go back to PENDING for re-moderation. Archived listings stay
      // archived — restoring is an explicit action.
      ...(existing.status === "APPROVED" && { status: "PENDING" as const }),
    },
  });

  return NextResponse.json({ product: serialize(updated) });
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const companyId = searchParams.get("companyId");
  if (!id || !companyId) {
    return NextResponse.json({ error: "id and companyId are required." }, { status: 400 });
  }

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Only a company owner or admin can delete listings." }, { status: 403 });
  }

  const existing = await prisma.b2bProduct.findUnique({ where: { id } });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Listing not found for this company." }, { status: 404 });
  }

  await prisma.b2bProduct.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
