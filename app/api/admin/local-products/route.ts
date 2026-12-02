import { createNotification, notifyCompanyMembers } from "@/features/notifications/server/notify";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession, isAdminUser, requireAdminApi } from "@/lib/require-admin";
import { getPageInfo, parseProductPageQuery } from "@/lib/validation/product-query";
import { localProductPatchSchema } from "@/lib/validation/product-mutation";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { sendTransactionalEmail } from "@/lib/email/send";
import { listingDecisionEmail } from "@/lib/email/templates";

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
    const {
      id: idParam,
      cursor,
      limit,
      search: parsedSearch,
      category: parsedCategory,
    } = parsedPage.data;
    const trackParam = searchParams.get("track"); // "B2B_WHOLESALE" or "B2C_RETAIL"
    const categoryParam = parsedCategory;
    const statusParam = searchParams.get("status");
    const searchParam = parsedSearch?.toLowerCase();
    const session = await getSession();
    const isAdmin = session?.user ? isAdminUser(session.user as { id: string; role?: string | null }) : false;

    // Non-admin queries (public marketplace) must require admin authentication if requesting non-APPROVED items
    if (!isAdmin && statusParam && statusParam.toUpperCase() !== "APPROVED") {
      return NextResponse.json({ error: "Unauthorized to view non-approved listings" }, { status: 401 });
    }

    const whereClause: Record<string, unknown> = {};

    if (idParam) {
      whereClause.id = idParam;
    }

    if (trackParam && trackParam !== "ALL") {
      const normTrack = trackParam.toUpperCase();
      whereClause.track = (normTrack === "B2B" || normTrack === "B2B_WHOLESALE" || normTrack === "LOCAL_B2B")
        ? "B2B_WHOLESALE"
        : (normTrack === "B2C" || normTrack === "B2C_RETAIL" || normTrack === "LOCAL_B2C")
        ? "B2C_RETAIL"
        : normTrack;
    }

    if (!isAdmin) {
      // Public marketplace visitors ONLY see APPROVED products
      whereClause.status = "APPROVED";
    } else if (statusParam && statusParam !== "ALL") {
      whereClause.status = statusParam.toUpperCase() === "APPROVED" || statusParam === "Approved" ? "APPROVED" : statusParam.toUpperCase();
    } else if (!statusParam) {
      whereClause.status = "APPROVED";
    }
    const andConditions: Record<string, unknown>[] = [];

    if (categoryParam && categoryParam !== "ALL") {
      const parts = categoryParam.split(/\s*(?:&|\/|,)\s*/).filter(Boolean);
      if (parts.length > 1) {
        andConditions.push({
          OR: [
            { category: { contains: categoryParam, mode: "insensitive" } },
            ...parts.map((part) => ({ category: { contains: part, mode: "insensitive" } })),
          ],
        });
      } else {
        whereClause.category = { contains: categoryParam, mode: "insensitive" };
      }
    }

    if (searchParam) {
      andConditions.push({
        OR: [
          { title: { contains: searchParam, mode: "insensitive" } },
          { brand: { contains: searchParam, mode: "insensitive" } },
          { contact: { contains: searchParam, mode: "insensitive" } },
          { sellerCompany: { contains: searchParam, mode: "insensitive" } },
          { district: { contains: searchParam, mode: "insensitive" } },
        ],
      });
    }

    if (andConditions.length > 0) {
      whereClause.AND = andConditions;
    }

    try {
      const products = await prisma.localProduct.findMany({
        where: whereClause,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        cursor: cursor && !idParam ? { id: cursor } : undefined,
        skip: cursor && !idParam ? 1 : 0,
        take: idParam ? 1 : limit + 1,
        select: {
          id: true,
          legacyId: true,
          companyId: true,
          title: true,
          subtitle: true,
          description: true,
          track: true,
          brand: true,
          category: true,
          district: true,
          city: true,
          region: true,
          condition: true,
          price: true,
          currency: true,
          moq: true,
          unit: true,
          image: true,
          contact: true,
          email: true,
          sellerCompany: true,
          isVerified: true,
          isLatest: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      const { page, pagination } = getPageInfo(products, idParam ? 1 : limit);
      const serializedProducts = page.map((product) => ({
        ...product,
        legacyId: product.legacyId?.toString() ?? null,
      }));
      return NextResponse.json(
        {
          products: serializedProducts,
          total: serializedProducts.length,
          pagination: idParam
            ? { limit: 1, hasMore: false, nextCursor: null }
            : pagination,
          source: "DATABASE",
        },
        { status: 200 },
      );
    } catch (dbErr) {
      console.warn("LocalProduct DB Query Error:", dbErr);
      return NextResponse.json({ products: [], total: 0, source: "DATABASE_EMPTY" }, { status: 200 });
    }
  } catch (err) {
    console.error("Error in GET /api/admin/local-products:", err);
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
    // Only admins may publish pre-approved listings directly; everyone
    // else's submissions go through moderation as PENDING.
    const requestedStatus = String(body.status || "APPROVED").toUpperCase();
    const normalizedStatus = isAdmin ? requestedStatus : "PENDING";

    const title = (body.title || body.productName || "").trim();
    const contact = (body.contact || "+251911000000").trim();
    const price = body.price || "Contact for Price";

    const requestedCompany =
      isAdmin && typeof body.companyId === "string" && body.companyId.trim()
        ? await prisma.company.findFirst({
            where: { id: body.companyId.trim(), businessTrack: "local_ecommerce" },
            select: { id: true, displayName: true },
          })
        : null;
    if (isAdmin && body.companyId && !requestedCompany) {
      return NextResponse.json(
        { error: "The selected Local company was not found." },
        { status: 400 },
      );
    }

    if (!title) {
      return NextResponse.json({ error: "Product Title is required" }, { status: 400 });
    }

    const created = await prisma.localProduct.create({
      data: {
        title,
        subtitle: body.subtitle || body.description || null,
        description: body.description || body.subtitle || null,
        track: body.track === "B2B_WHOLESALE" || body.track === "b2b" ? "B2B_WHOLESALE" : "B2C_RETAIL",
        brand: body.brand || null,
        category: body.category || "General",
        district: body.district || body.destination || "Bole",
        city: body.city || "Addis Ababa",
        condition: body.condition || "Brand New",
        price,
        priceAmount: parsePriceAmount(price),
        currency: body.currency || "ETB",
        moq: body.moq || (body.track === "B2B_WHOLESALE" ? "10 quintals" : null),
        unit: body.unit || null,
        image: body.image || body.imageUrl || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
        contact,
        email: body.email || null,
        sellerCompany: requestedCompany?.displayName || body.sellerCompany || "Verified Supplier",
        status:
          normalizedStatus === "PENDING"
            ? "PENDING"
            : normalizedStatus === "REJECTED"
              ? "REJECTED"
              : "APPROVED",
        userId: session.user.id,
        companyId: requestedCompany?.id ?? null,
      },
    });

    return NextResponse.json(
      {
        product: { ...created, legacyId: created.legacyId?.toString() ?? null },
        message: "Local Product created successfully",
      },
      { status: 201 },
    );
  } catch (err: unknown) {
    console.error("Error in POST /api/admin/local-products:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const parsedBody = localProductPatchSchema.safeParse(await request.json());
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Invalid local product update", details: parsedBody.error.flatten() },
        { status: 400 },
      );
    }
    const {
      id, status, title, price, moq, track, contact, category, district,
      description, city, region, condition, image, email, companyId, isLatest,
    } = parsedBody.data;

    const assignedCompany = companyId
      ? await prisma.company.findFirst({
          where: { id: companyId, businessTrack: "local_ecommerce" },
          select: { id: true, displayName: true },
        })
      : null;
    if (companyId && !assignedCompany) {
      return NextResponse.json(
        { error: "The selected Local company was not found." },
        { status: 400 },
      );
    }

    const previous = await prisma.localProduct.findUnique({ where: { id }, select: { status: true } });
    const updated = await prisma.localProduct.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(track && { track }),
        ...(title && { title }),
        ...(price && { price, priceAmount: parsePriceAmount(price) }),
        ...(moq !== undefined && { moq }),
        ...(contact && { contact }),
        ...(category && { category }),
        ...(district && { district }),
        ...(description !== undefined && { description }),
        ...(city !== undefined && { city }),
        ...(region !== undefined && { region }),
        ...(condition !== undefined && { condition }),
        ...(image !== undefined && { image }),
        ...(email !== undefined && { email }),
        ...(isLatest !== undefined && { isLatest }),
        ...(companyId !== undefined && {
          company: companyId ? { connect: { id: companyId } } : { disconnect: true },
          ...(assignedCompany && { sellerCompany: assignedCompany.displayName }),
        }),
      },
    });

    // Mirror the B2B moderation notification so local sellers hear back too.
    if ((status === "APPROVED" || status === "REJECTED") && previous?.status !== status) {
      const notification = {
        type: "LISTING_DECISION" as const,
        title: `Listing ${status === "APPROVED" ? "approved" : "rejected"}: ${updated.title}`,
        link: "/mydashboard/seller/listings?tab=local",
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
          productName: updated.title,
          approved: status === "APPROVED",
          companyName: company?.displayName ?? updated.sellerCompany,
          dashboardPath: "/mydashboard/seller/listings?tab=local",
        });

        sendTransactionalEmail({ kind: `listing.${status.toLowerCase()}`, to: recipient, subject, html });
      }
    }

    return NextResponse.json(
      {
        product: { ...updated, legacyId: updated.legacyId?.toString() ?? null },
        message: "Local product updated",
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Error in PATCH /api/admin/local-products:", err);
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

    await prisma.localProduct.delete({
      where: { id: String(id) },
    });

    return NextResponse.json({ message: "Local product deleted from database" }, { status: 200 });
  } catch (err) {
    console.error("Error in DELETE /api/admin/local-products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
