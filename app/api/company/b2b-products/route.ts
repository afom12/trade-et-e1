import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { isAdminUser } from "@/lib/require-admin";
import { requireCompanyMember, requireCompanyManager } from "@/lib/company-membership";
import { getCompanyAccessLevel } from "@/lib/company-access";
import { isListingStatus, sellerPostStatus } from "@/lib/listing-options";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { revalidateAfricaTrade } from "@/features/africa-trade/server/cache-tags";
import { GLOBAL_SELLER_PRODUCTS_CACHE_TAG } from "@/lib/global-seller-products";
import { b2bPostMarketplace, isB2bPostMarketplace, postingBlock } from "@/lib/marketplace-allowance";
import {
  checkRestore,
  getMarketplacePostingAccess,
  getPostingAccessFor,
  isTrialActive,
  recordPostUsage,
  withPostingLock,
} from "@/lib/marketplace-posting-access";
import { isCompanyLocked, LOCKED_ACCOUNT_MESSAGE } from "@/lib/company-lock";

/**
 * Seller posts must show on the marketplace right after posting. Expire the
 * cached lists at once; the "max" profile served one more stale response.
 */
const EXPIRE_NOW = { expire: 0 };

/** Posts under an Africa or Global package are also shown on those marketplaces. */
function revalidateAfricaProducts() {
  revalidateAfricaTrade(EXPIRE_NOW);
  revalidateTag(GLOBAL_SELLER_PRODUCTS_CACHE_TAG, EXPIRE_NOW);
}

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

  // Posts of one marketplace; legacy posts without one belong to International B2B.
  const marketplaceParam = searchParams.get("marketplace") ?? "INTERNATIONAL_B2B";
  if (!isB2bPostMarketplace(marketplaceParam)) {
    return NextResponse.json({ error: "Invalid marketplace." }, { status: 400 });
  }
  const marketplaceWhere: Prisma.B2bProductWhereInput =
    marketplaceParam === "INTERNATIONAL_B2B"
      ? { OR: [{ marketplaces: { has: "INTERNATIONAL_B2B" } }, { marketplaces: { isEmpty: true } }] }
      : { marketplaces: { has: marketplaceParam } };
  const scope: Prisma.B2bProductWhereInput = { companyId, AND: [marketplaceWhere] };

  const where: Prisma.B2bProductWhereInput = { companyId, AND: [marketplaceWhere] };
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
  const [products, total, statusGroups, access, posting] = await Promise.all([
    prisma.b2bProduct.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.b2bProduct.count({ where }),
    prisma.b2bProduct.groupBy({ by: ["status"], where: scope, _count: true }),
    getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B"),
    getMarketplacePostingAccess(companyId).then((all) => all[marketplaceParam]),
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
    marketplace: marketplaceParam,
    // This marketplace's own allowance, as Package Manager defines it.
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
  if (!isAdmin && isCompanyLocked(company)) {
    return NextResponse.json({ error: LOCKED_ACCOUNT_MESSAGE, code: "SELLER_LOCKED" }, { status: 403 });
  }

  // Each post is made for one marketplace and counts only against the posts
  // that marketplace's packages allow (same rule as Package Manager).
  const marketplace = body.marketplace ?? "INTERNATIONAL_B2B";
  if (!isB2bPostMarketplace(marketplace)) {
    return NextResponse.json(
      { error: "marketplace must be INTERNATIONAL_B2B, AFRICA_B2B or GLOBAL_MARKET." },
      { status: 400 }
    );
  }
  // Feature flags (featured tier, auto-approval) still come from the track access.
  const access = await getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B");

  const result = await withPostingLock(companyId, marketplace, async (tx) => {
    const posting = await getPostingAccessFor(companyId, marketplace, new Date(), tx);
    const blocked = postingBlock(marketplace, posting);
    if (blocked) return { blocked } as const;
    const product = await tx.b2bProduct.create({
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
        // A live package covers this marketplace, so the post goes straight to it.
        status: sellerPostStatus(access),
        marketplaces: [marketplace],
        userId: session.user.id,
        companyId,
      },
    });
    // The slot stays used even if this post is later archived or deleted.
    await recordPostUsage(tx, {
      companyId, marketplace, productType: "B2B", productId: product.id, action: "CREATE", userId: session.user.id,
    });
    return { product } as const;
  });
  if (!result.product) {
    return NextResponse.json({ error: result.blocked.message, code: result.blocked.code }, { status: 403 });
  }
  const created = result.product;
  if (created.status === "APPROVED") {
    revalidateTag(HOMEPAGE_CACHE_TAGS.products, EXPIRE_NOW);
    revalidateAfricaProducts();
  }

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
    revalidateAfricaProducts();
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

    // A restored post uses a slot on the marketplace it was made for.
    const marketplace = b2bPostMarketplace(existing);
    const access = await getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B");
    const result = await withPostingLock(companyId, marketplace, async (tx) => {
      const { blocked, usesSlot } = await checkRestore(tx, companyId, marketplace, id);
      if (blocked) return { blocked } as const;
      if (usesSlot) {
        await recordPostUsage(tx, {
          companyId, marketplace, productType: "B2B", productId: id, action: "RESTORE", userId: session.user.id,
        });
      }
      return {
        product: await tx.b2bProduct.update({ where: { id }, data: { status: sellerPostStatus(access) } }),
      } as const;
    });
    if (!result.product) {
      return NextResponse.json({ error: result.blocked.message, code: result.blocked.code }, { status: 403 });
    }
    const restored = result.product;
    if (restored.status === "APPROVED") {
      revalidateTag(HOMEPAGE_CACHE_TAGS.products, EXPIRE_NOW);
      revalidateAfricaProducts();
    }
    return NextResponse.json({ product: serialize(restored) });
  }

  // Fixed to INTERNATIONAL_B2B — this route is exclusively for B2bProduct
  // listings, independent of the company's own native businessTrack.
  const access = await getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B");
  // During the free trial the company may still edit its trial post.
  const trialEdit = !access.canPostProducts && (await isTrialActive(companyId, b2bPostMarketplace(existing)));
  if (!access.canPostProducts && !trialEdit) {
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
      // Live and in-review posts follow the package: published when it grants
      // marketplace visibility, otherwise back to review. Rejected and
      // archived listings keep their status.
      ...((existing.status === "APPROVED" || existing.status === "PENDING") && { status: sellerPostStatus(access) }),
    },
  });
  revalidateAfricaProducts();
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

  const existing = await prisma.b2bProduct.findUnique({ where: { id } });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Listing not found for this company." }, { status: 404 });
  }

  await prisma.b2bProduct.delete({ where: { id } });
  revalidateAfricaProducts();
  return NextResponse.json({ success: true });
}
