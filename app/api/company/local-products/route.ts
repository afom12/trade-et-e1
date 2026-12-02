import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { isAdminUser } from "@/lib/require-admin";
import { requireCompanyMember, requireCompanyManager } from "@/lib/company-membership";
import { getCompanyAccessLevel } from "@/lib/company-access";
import { postingBlock } from "@/lib/marketplace-allowance";
import { checkRestore, getPostingAccessFor, isTrialActive, recordPostUsage, withPostingLock } from "@/lib/marketplace-posting-access";
import { isListingStatus, sellerPostStatus } from "@/lib/listing-options";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { isCompanyLocked, LOCKED_ACCOUNT_MESSAGE } from "@/lib/company-lock";

/**
 * Seller posts must show on the marketplace right after posting. Expire the
 * cached lists at once; the "max" profile served one more stale response.
 */
const EXPIRE_NOW = { expire: 0 };

const localProductImagesSchema = z.array(z.string().url().max(2000)).max(8);

/** `legacyId` is a BigInt, which JSON.stringify cannot serialize. */
function serialize<T extends { legacyId?: bigint | null }>(product: T) {
  return { ...product, legacyId: product.legacyId?.toString() ?? null };
}

/**
 * LocalProduct posts for the two local marketplaces: Local B2B wholesale
 * listings and Local Market (LOCAL_SHOP) retail ads. Each uses its own
 * package allowance.
 */
const LOCAL_MARKETPLACE_TRACK = { LOCAL_B2B: "B2B_WHOLESALE", LOCAL_SHOP: "B2C_RETAIL" } as const;
type LocalMarketplace = keyof typeof LOCAL_MARKETPLACE_TRACK;

function parseLocalMarketplace(value: unknown): LocalMarketplace | null {
  if (value === undefined || value === null || value === "") return "LOCAL_B2B";
  return value === "LOCAL_B2B" || value === "LOCAL_SHOP" ? value : null;
}

function marketplaceOfTrack(track: string): LocalMarketplace {
  return track === "B2C_RETAIL" ? "LOCAL_SHOP" : "LOCAL_B2B";
}

/** Retail ads stay live for 30 days from posting or restoring, as on the classifieds page. */
function retailExpiry() {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);
  return expiresAt;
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

  const marketplace = parseLocalMarketplace(searchParams.get("marketplace"));
  if (!marketplace) {
    return NextResponse.json({ error: "marketplace must be LOCAL_B2B or LOCAL_SHOP." }, { status: 400 });
  }
  const track = LOCAL_MARKETPLACE_TRACK[marketplace];
  const where: Prisma.LocalProductWhereInput = { companyId, track };
  if (isListingStatus(statusParam)) {
    where.status = statusParam;
  }
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
    ];
  }

  // This route is exclusively for LocalProduct (Local B2B track) listings,
  // regardless of the company's own native businessTrack — a company can
  // hold packages for both tracks (see lib/company-access.ts).
  const [products, total, statusGroups, access, posting] = await Promise.all([
    prisma.localProduct.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.localProduct.count({ where }),
    prisma.localProduct.groupBy({
      by: ["status"],
      where: { companyId, track },
      _count: true,
    }),
    getCompanyAccessLevel(companyId, "LOCAL_B2B"),
    getPostingAccessFor(companyId, marketplace),
  ]);

  const counts = statusGroups.reduce<Record<string, number>>((acc, group) => {
    acc[group.status] = group._count;
    return acc;
  }, {});

  return NextResponse.json({
    products: products.map(serialize),
    total,
    page,
    pageSize,
    counts,
    // Local B2B's own allowance, as Package Manager defines it.
    quota: {
      used: posting.used,
      max: posting.maxListings,
      packageName: access?.packageName ?? null,
      hasActiveSubscription: posting.canPost,
      // Free trial on this marketplace: posting is allowed without a package.
      trial: posting.trial
        ? { status: posting.trial.status, endsAt: posting.trial.endsAt.toISOString() }
        : null,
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
  if (!body.title || !body.contact || !body.category) {
    return NextResponse.json({ error: "Title, category, and contact phone are required." }, { status: 400 });
  }
  const parsedImages = localProductImagesSchema.safeParse(
    body.images ?? (body.image ? [body.image] : []),
  );
  if (!parsedImages.success) {
    return NextResponse.json(
      { error: "Provide no more than 8 valid product image URLs." },
      { status: 400 },
    );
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
  if (!isAdmin && isCompanyLocked(company)) {
    return NextResponse.json({ error: LOCKED_ACCOUNT_MESSAGE, code: "SELLER_LOCKED" }, { status: 403 });
  }

  // Local B2B posts count only against Local B2B packages (same rule as Package Manager).
  const marketplace = parseLocalMarketplace(body.marketplace);
  if (!marketplace) {
    return NextResponse.json({ error: "marketplace must be LOCAL_B2B or LOCAL_SHOP." }, { status: 400 });
  }
  const isRetail = marketplace === "LOCAL_SHOP";
  const access = await getCompanyAccessLevel(companyId, "LOCAL_B2B");
  const result = await withPostingLock(companyId, marketplace, async (tx) => {
    const posting = await getPostingAccessFor(companyId, marketplace, new Date(), tx);
    const blocked = postingBlock(marketplace, posting);
    if (blocked) return { blocked } as const;
    const product = await tx.localProduct.create({
      data: {
        track: LOCAL_MARKETPLACE_TRACK[marketplace],
        title: String(body.title).trim(),
        subtitle: body.subtitle || null,
        description: body.description || null,
        brand: body.brand || null,
        category: String(body.category).trim(),
        district: body.district || null,
        city: body.city || "Addis Ababa",
        region: body.region || "Addis Ababa",
        condition: body.condition || "Brand New",
        price: body.price || "Inquire Bulk Quote",
        priceAmount: parsePriceAmount(body.price),
        moq: body.moq || null,
        unit: body.unit || null,
        image: parsedImages.data[0] || body.image || "",
        images: parsedImages.data,
        contact: String(body.contact).trim(),
        email: body.email || company.email || null,
        sellerCompany: company.displayName,
        isVerified: false,
        // A live Local B2B package covers this post, so it goes straight to that marketplace.
        status: sellerPostStatus(access),
        marketplaces: [marketplace],
        ...(isRetail && { expiresAt: retailExpiry(), sellerName: company.displayName, sellerPhone: String(body.contact).trim() }),
        userId: session.user.id,
        companyId,
      },
    });
    // The slot stays used even if this post is later archived or deleted.
    await recordPostUsage(tx, {
      companyId, marketplace, productType: "LOCAL", productId: product.id, action: "CREATE", userId: session.user.id,
    });
    return { product } as const;
  });
  if (!result.product) {
    return NextResponse.json({ error: result.blocked.message, code: result.blocked.code }, { status: 403 });
  }
  const created = result.product;
  if (created.status === "APPROVED") revalidateTag(HOMEPAGE_CACHE_TAGS.products, EXPIRE_NOW);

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

  const existing = await prisma.localProduct.findUnique({ where: { id } });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Listing not found for this company." }, { status: 404 });
  }

  // ── Archive: reversible take-down. Frees a slot against the listing cap. ──
  if (action === "archive") {
    if (existing.status === "ARCHIVED") {
      return NextResponse.json({ error: "This listing is already archived." }, { status: 400 });
    }
    const archived = await prisma.localProduct.update({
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

    // A restored post uses a slot on its own marketplace again; a retail ad
    // gets a fresh 30-day run.
    const marketplace = marketplaceOfTrack(existing.track);
    const access = await getCompanyAccessLevel(companyId, "LOCAL_B2B");
    const result = await withPostingLock(companyId, marketplace, async (tx) => {
      const { blocked, usesSlot } = await checkRestore(tx, companyId, marketplace, id);
      if (blocked) return { blocked } as const;
      if (usesSlot) {
        await recordPostUsage(tx, {
          companyId, marketplace, productType: "LOCAL", productId: id, action: "RESTORE", userId: session.user.id,
        });
      }
      return {
        product: await tx.localProduct.update({
          where: { id },
          data: { status: sellerPostStatus(access), ...(marketplace === "LOCAL_SHOP" && { expiresAt: retailExpiry() }) },
        }),
      } as const;
    });
    if (!result.product) {
      return NextResponse.json({ error: result.blocked.message, code: result.blocked.code }, { status: 403 });
    }
    const restored = result.product;
    if (restored.status === "APPROVED") revalidateTag(HOMEPAGE_CACHE_TAGS.products, EXPIRE_NOW);
    return NextResponse.json({ product: serialize(restored) });
  }

  // Fixed to LOCAL_B2B — this route is exclusively for LocalProduct
  // listings, independent of the company's own native businessTrack.
  const access = await getCompanyAccessLevel(companyId, "LOCAL_B2B");
  // During the free trial the company may still edit its trial posts.
  const trialEdit = !access.canPostProducts && (await isTrialActive(companyId, marketplaceOfTrack(existing.track)));
  if (!access.canPostProducts && !trialEdit) {
    return NextResponse.json(
      {
        error: "Editing listings requires an active Local B2B package with marketplace visibility.",
        code: "PACKAGE_ACCESS_REQUIRED",
      },
      { status: 403 }
    );
  }

  const {
    title, subtitle, description, brand, category, district, city, region,
    price, currency, moq, unit, contact, email, image, images, condition,
  } = body;
  const parsedImages = images === undefined ? null : localProductImagesSchema.safeParse(images);
  if (parsedImages && !parsedImages.success) {
    return NextResponse.json(
      { error: "Provide no more than 8 valid product image URLs." },
      { status: 400 },
    );
  }

  const updated = await prisma.localProduct.update({
    where: { id },
    data: {
      ...(title && { title: String(title).trim() }),
      ...(subtitle !== undefined && { subtitle }),
      ...(description !== undefined && { description }),
      ...(brand !== undefined && { brand }),
      ...(category && { category: String(category).trim() }),
      ...(district !== undefined && { district }),
      ...(city !== undefined && { city }),
      ...(region !== undefined && { region }),
      ...(price !== undefined && { price, priceAmount: parsePriceAmount(price) }),
      ...(currency !== undefined && { currency }),
      ...(moq !== undefined && { moq }),
      ...(unit !== undefined && { unit }),
      ...(contact && { contact: String(contact).trim() }),
      ...(email !== undefined && { email }),
      ...(image !== undefined && { image }),
      ...(parsedImages?.success && {
        images: parsedImages.data,
        image: parsedImages.data[0] || image || existing.image,
      }),
      ...(condition !== undefined && { condition }),
      // Live and in-review posts follow the package: published when it grants
      // marketplace visibility, otherwise back to review. Rejected and
      // archived listings keep their status.
      ...((existing.status === "APPROVED" || existing.status === "PENDING") && { status: sellerPostStatus(access) }),
    },
  });
  if (updated.status === "APPROVED") revalidateTag(HOMEPAGE_CACHE_TAGS.products, EXPIRE_NOW);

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

  const existing = await prisma.localProduct.findUnique({ where: { id } });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Listing not found for this company." }, { status: 404 });
  }

  await prisma.localProduct.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
