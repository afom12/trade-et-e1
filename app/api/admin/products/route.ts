import { createNotification, notifyCompanyMembers } from "@/features/notifications/server/notify";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { b2bPostMarketplaceWhere } from "@/lib/africa-seller-products";
import { getSession, isAdminUser, requireAdminApi } from "@/lib/require-admin";
import { resolvePosterCompanyId } from "@/lib/lead-routing";
import {
  getPageInfo,
  getPublicProductCacheHeaders,
  parseProductPageQuery,
} from "@/lib/validation/product-query";
import { b2bProductPatchSchema } from "@/lib/validation/product-mutation";
import { limitPublicSearch } from "@/lib/search-rate-limit";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import {
  INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES,
  resolveInternationalB2BListingCategory,
} from "@/lib/marketplace-product-categories";
import { sendTransactionalEmail } from "@/lib/email/send";
import { listingDecisionEmail } from "@/lib/email/templates";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

export interface B2BProductItem {
  id: number | string;
  userID?: number | string;
  productName: string;
  description?: string | null;
  quality?: string | null;
  transaction?: "Seller" | "Buyer" | string;
  categoryId?: number | null;
  subcategoryId?: number | null;
  price?: string | null;
  quantity?: string | null;
  location?: string | null;
  image?: string | null;
  paymentTerm?: string | null;
  contact?: string | null;
  email?: string | null;
  isFeatured?: boolean;
  isLatest?: boolean;
  packageTier?: string;
  status: "Approved" | "Pending" | "Rejected";
  createdAt?: string;
  updatedAt?: string;
  marketplace?: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedPage = parseProductPageQuery(searchParams);
    if (!parsedPage.success) {
      return NextResponse.json(
        { error: "Invalid product query", details: parsedPage.error.flatten() },
        { status: 400 },
      );
    }
    const { id: idParam, cursor, limit, search: parsedSearch, category: parsedCategory } = parsedPage.data;
    const categoryParam = searchParams.get("category");
    const statusParam = searchParams.get("status");
    const featuredParam = searchParams.get("featured");
    const latestParam = searchParams.get("latest");
    const marketCategoryParam = searchParams.get("marketCategory");
    const includeCategoryCounts = searchParams.get("includeCategoryCounts") === "true";
    const searchParam = parsedSearch?.toLowerCase();

    const isPublicQuery = !statusParam || statusParam.toUpperCase() === "APPROVED" || statusParam === "Approved";

    if (!isPublicQuery) {
      const authResult = await requireAdminApi();
      if ("error" in authResult) return authResult.error;
    } else if (searchParam) {
      // Public B2B catalogue text search (search audit #7); browsing is not counted.
      const limited = await limitPublicSearch(request, "b2b-public-search");
      if (limited) return limited;
    }

    // 1. Query PostgreSQL first
    try {
      const whereClause: Record<string, unknown> = {};

      if (idParam) {
        whereClause.id = idParam;
      }

      // `marketplace=INTERNATIONAL_B2B` (the public International B2B catalog)
      // matches its server-rendered first page: posts made only for Africa or
      // Global show on those marketplaces instead. Admin views and lookups by id
      // stay unfiltered (Global cards link to the B2B detail page).
      const internationalOnly =
        isPublicQuery && !idParam && searchParams.get("marketplace") === "INTERNATIONAL_B2B";
      if (internationalOnly) {
        whereClause.AND = [b2bPostMarketplaceWhere("INTERNATIONAL_B2B")];
      }

      if (statusParam && statusParam !== "ALL") {
        whereClause.status = statusParam.toUpperCase();
      } else if (!statusParam) {
        // Public default: Only return APPROVED products
        whereClause.status = "APPROVED";
      }

      if (featuredParam === "true") {
        whereClause.isFeatured = true;
      }

      if (latestParam === "true") {
        whereClause.isLatest = true;
      }

      if (categoryParam && categoryParam !== "ALL" && categoryParam !== "0") {
        whereClause.categoryId = Number(parsedCategory);
      }

      if (searchParam) {
        whereClause.OR = [
          { productName: { contains: searchParam, mode: "insensitive" } },
          { description: { contains: searchParam, mode: "insensitive" } },
          { quality: { contains: searchParam, mode: "insensitive" } },
          { location: { contains: searchParam, mode: "insensitive" } },
          { destination: { contains: searchParam, mode: "insensitive" } },
          { contact: { contains: searchParam, mode: "insensitive" } },
          { email: { contains: searchParam, mode: "insensitive" } },
          {
            company: {
              is: {
                OR: [
                  { displayName: { contains: searchParam, mode: "insensitive" } },
                  { legalName: { contains: searchParam, mode: "insensitive" } },
                ],
              },
            },
          },
          {
            user: {
              is: {
                OR: [
                  { name: { contains: searchParam, mode: "insensitive" } },
                  { email: { contains: searchParam, mode: "insensitive" } },
                ],
              },
            },
          },
        ];
      }

      const requestedMarketCategory = INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES.find(
        (name) => name.toLowerCase() === marketCategoryParam?.toLowerCase(),
      );
      if (marketCategoryParam && !requestedMarketCategory) {
        return NextResponse.json({ error: "Unknown International B2B category." }, { status: 400 });
      }

      let categoryCounts: Record<string, number> | undefined;
      if (includeCategoryCounts) {
        const categoryRows = await prisma.b2bProduct.findMany({
          where: { status: "APPROVED", ...(internationalOnly && b2bPostMarketplaceWhere("INTERNATIONAL_B2B")) },
          select: { productName: true, description: true, quality: true, categoryId: true },
        });
        categoryCounts = Object.fromEntries(INTERNATIONAL_B2B_LISTING_CATEGORY_NAMES.map((name) => [name, 0]));
        for (const product of categoryRows) {
          const category = resolveInternationalB2BListingCategory(product);
          categoryCounts[category] = (categoryCounts[category] ?? 0) + 1;
        }
      }

      if (requestedMarketCategory) {
        const candidates = await prisma.b2bProduct.findMany({
          where: whereClause,
          select: { id: true, productName: true, description: true, quality: true, categoryId: true },
        });
        const matchingIds = candidates
          .filter((product) => resolveInternationalB2BListingCategory(product) === requestedMarketCategory)
          .map((product) => product.id);
        whereClause.id = idParam
          ? (matchingIds.includes(idParam) ? idParam : { in: [] })
          : { in: matchingIds };
      }

      let dbProducts;
      try {
        dbProducts = await prisma.b2bProduct.findMany({
          where: whereClause,
          // The public International B2B catalog lists newest posts first.
          orderBy: internationalOnly
            ? [{ createdAt: "desc" }, { id: "desc" }]
            : [{ isLatest: "desc" }, { createdAt: "desc" }, { id: "desc" }],
          cursor: cursor && !idParam ? { id: cursor } : undefined,
          skip: cursor && !idParam ? 1 : 0,
          take: idParam ? 1 : limit + 1,
          select: {
            id: true,
            companyId: true,
            productName: true,
            description: true,
            quality: true,
            transaction: true,
            categoryId: true,
            price: true,
            quantity: true,
            destination: true,
            location: true,
            image: true,
            paymentTerm: true,
            contact: true,
            email: true,
            isFeatured: true,
            isLatest: true,
            packageTier: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            company: {
              select: {
                displayName: true,
                legalName: true,
              },
            },
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        });
      } catch (findErr) {
        console.warn("Retrying B2B products query without isLatest sort fallback:", findErr);
        dbProducts = await prisma.b2bProduct.findMany({
          where: whereClause,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          cursor: cursor && !idParam ? { id: cursor } : undefined,
          skip: cursor && !idParam ? 1 : 0,
          take: idParam ? 1 : limit + 1,
          select: {
            id: true,
            companyId: true,
            productName: true,
            description: true,
            quality: true,
            transaction: true,
            categoryId: true,
            price: true,
            quantity: true,
            destination: true,
            location: true,
            image: true,
            paymentTerm: true,
            contact: true,
            email: true,
            isFeatured: true,
            isLatest: true,
            packageTier: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            company: {
              select: {
                displayName: true,
                legalName: true,
              },
            },
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        });
      }

      const { page, pagination } = getPageInfo(dbProducts, idParam ? 1 : limit);
      const formatted = page.map((p) => {
        const postedByName = p.company?.displayName || p.company?.legalName || p.user?.name || p.user?.email || "Verified Supplier";
        return {
          id: p.id,
          companyId: p.companyId,
          productName: p.productName,
          description: p.description,
          quality: p.quality,
          transaction: p.transaction === "BUYER_RFQ" ? "Buyer" : "Seller",
          categoryId: p.categoryId,
          price: p.price,
          quantity: p.quantity,
          destination: p.destination,
          location: p.location,
          image: p.image,
          paymentTerm: p.paymentTerm,
          contact: p.contact,
          email: p.email,
          postedBy: postedByName,
          sellerCompany: postedByName,
          isFeatured: p.isFeatured,
          isLatest: p.isLatest,
          packageTier: p.packageTier,
          status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
          marketplace: "b2b",
        };
      });
      return NextResponse.json(
        {
          products: formatted,
          total: formatted.length,
          pagination: idParam
            ? { limit: 1, hasMore: false, nextCursor: null }
            : pagination,
          categoryCounts,
          categoryTotal: categoryCounts
            ? Object.values(categoryCounts).reduce((sum, count) => sum + count, 0)
            : undefined,
          source: "DATABASE",
        },
        {
          status: 200,
          headers: isPublicQuery ? getPublicProductCacheHeaders(parsedPage.data) : undefined,
        },
      );
    } catch (dbErr) {
      console.error("PostgreSQL B2B product query failed:", dbErr);
      return NextResponse.json({ error: "Unable to load products from the database" }, { status: 503 });
    }
  } catch (err) {
    console.error("Error in GET /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const isAdmin = isAdminUser(session.user as { id: string; role?: string | null });

    const body = await request.json();
    if (!body.productName || !body.contact) {
      return NextResponse.json({ error: "Product name and contact phone are required" }, { status: 400 });
    }

    try {
      // Only admins may publish pre-approved / featured listings directly.
      // Everyone else's submissions go through moderation as PENDING.
      const requestedStatus = String(body.status || "APPROVED").toUpperCase();
      const normalizedStatus = isAdmin ? requestedStatus : "PENDING";

      // Link the listing to the poster's company when they have exactly one.
      // Without this the row carries only a userId, and every buyer inquiry
      // against it is unroutable — it can never reach a supplier's leads inbox.
      const requestedCompanyId =
        isAdmin && typeof body.companyId === "string" && body.companyId.trim()
          ? body.companyId.trim()
          : null;
      if (requestedCompanyId) {
        const company = await prisma.company.findFirst({
          where: { id: requestedCompanyId, businessTrack: "international_b2b" },
          select: { id: true },
        });
        if (!company) {
          return NextResponse.json(
            { error: "The selected International B2B company was not found." },
            { status: 400 },
          );
        }
      }
      const companyId = isAdmin
        ? requestedCompanyId
        : await resolvePosterCompanyId(session.user.id, "international_b2b");

      const txType =
        body.transaction === "Buyer"
          ? "BUYER_RFQ"
          : body.transaction === "Leasing"
            ? "LEASING"
            : "SELLER_LISTING";

      const created = await prisma.b2bProduct.create({
        data: {
          productName: body.productName.trim(),
          quality: body.quality || "Standard",
          transaction: txType,
          categoryId: body.categoryId ? Number(body.categoryId) : 1,
          price: body.price || "",
          priceAmount: parsePriceAmount(body.price),
          quantity: body.quantity || "1 container",
          destination: body.destination || "Djibouti Port",
          location: body.location || "Addis Ababa, Ethiopia",
          image: body.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
          paymentTerm: body.paymentTerm || "LC / Escrow",
          contact: body.contact.trim(),
          email: body.email || "customerservice@tradethiopia.com",
          isFeatured: isAdmin ? Boolean(body.isFeatured) : false,
          isLatest: isAdmin ? Boolean(body.isLatest) : false,
          packageTier: isAdmin ? body.packageTier || "FREE" : "FREE",
          status:
            normalizedStatus === "PENDING"
              ? "PENDING"
              : normalizedStatus === "REJECTED"
                ? "REJECTED"
                : "APPROVED",
          userId: session.user.id,
          companyId,
        },
      });

      return NextResponse.json(
        {
          product: { ...created, legacyId: created.legacyId?.toString() ?? null },
          message: "Product created in Database",
        },
        { status: 201 },
      );
    } catch (dbErr) {
      console.error("Database B2B product create failed:", dbErr);
      return NextResponse.json({ error: "Unable to create product in the database" }, { status: 503 });
    }
  } catch (err) {
    console.error("Error in POST /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const parsedBody = b2bProductPatchSchema.safeParse(await request.json());
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Invalid product update", details: parsedBody.error.flatten() },
        { status: 400 },
      );
    }
    const {
      id, status, productName, description, quality, quantity, contact, email,
      categoryId, price, destination, location, image, paymentTerm, companyId,
      transaction, isFeatured, isLatest, packageTier,
    } = parsedBody.data;

    if (companyId) {
      const company = await prisma.company.findFirst({
        where: { id: companyId, businessTrack: "international_b2b" },
        select: { id: true },
      });

      revalidateTag(HOMEPAGE_CACHE_TAGS.products, "max");
      if (!company) {
        return NextResponse.json(
          { error: "The selected International B2B company was not found." },
          { status: 400 },
        );
      }
    }

    // Try updating DB first
    try {
      const previous = await prisma.b2bProduct.findUnique({ where: { id }, select: { status: true } });
      const updated = await prisma.b2bProduct.update({
        where: { id },
        data: {
          ...(status && { status }),
          ...(productName && { productName }),
          ...(description !== undefined && { description }),
          ...(quality !== undefined && { quality }),
          ...(quantity && { quantity }),
          ...(contact && { contact }),
          ...(email && { email }),
          ...(price !== undefined && { price, priceAmount: parsePriceAmount(price) }),
          ...(destination !== undefined && { destination }),
          ...(location !== undefined && { location }),
          ...(image !== undefined && { image }),
          ...(paymentTerm !== undefined && { paymentTerm }),
          ...(companyId !== undefined && { companyId }),
          ...(isFeatured !== undefined && { isFeatured: Boolean(isFeatured) }),
          ...(isLatest !== undefined && { isLatest: Boolean(isLatest) }),
          ...(packageTier && { packageTier }),
          ...(categoryId && { categoryId: Number(categoryId) }),
          ...(transaction && {
            transaction:
              transaction === "Buyer"
                ? "BUYER_RFQ"
                : transaction === "Leasing"
                  ? "LEASING"
                  : "SELLER_LISTING",
          }),
        },
      });
      revalidateTag(HOMEPAGE_CACHE_TAGS.products, "max");
      // Tell the supplier when a moderation decision lands, so a listing sitting
      // in PENDING doesn't leave them guessing whether the platform is broken.
      if ((status === "APPROVED" || status === "REJECTED") && previous?.status !== status) {
        const notification = {
          type: "LISTING_DECISION" as const,
          title: `Listing ${status === "APPROVED" ? "approved" : "rejected"}: ${updated.productName}`,
          link: "/mydashboard/seller/listings",
        };
        if (updated.companyId) notifyCompanyMembers(updated.companyId, notification);
        else if (updated.userId) createNotification({ ...notification, userId: updated.userId });
        const company = updated.companyId
          ? await prisma.company.findUnique({
              where: { id: updated.companyId },
              select: { displayName: true, email: true },
            })
          : null;

        const recipient = company?.email ?? updated.email;

        if (recipient) {
          const { subject, html } = listingDecisionEmail({
            productName: updated.productName,
            approved: status === "APPROVED",
            companyName: company?.displayName ?? null,
            dashboardPath: "/mydashboard/seller/listings",
          });

          sendTransactionalEmail({ kind: `listing.${status.toLowerCase()}`, to: recipient, subject, html });
        }
      }

      return NextResponse.json(
        {
          product: { ...updated, legacyId: updated.legacyId?.toString() ?? null },
          message: "Product updated in DB",
        },
        { status: 200 },
      );
    } catch (dbErr) {
      console.error("Database B2B product update failed:", dbErr);
      return NextResponse.json({ error: "Unable to update product in the database" }, { status: 503 });
    }
  } catch (err) {
    console.error("Error in PATCH /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }

    try {
      await prisma.b2bProduct.delete({
        where: { id: String(id) },
      });
      revalidateTag(HOMEPAGE_CACHE_TAGS.products, "max");
      return NextResponse.json({ message: "Product deleted from Database" }, { status: 200 });
    } catch (dbErr) {
      console.error("Database B2B product delete failed:", dbErr);
      return NextResponse.json({ error: "Unable to delete product from the database" }, { status: 503 });
    }
  } catch (err) {
    console.error("Error in DELETE /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
