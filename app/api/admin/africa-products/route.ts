import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { getPageInfo, parseProductPageQuery } from "@/lib/validation/product-query";
import { africaProductPatchSchema } from "@/lib/validation/product-mutation";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

const countryCodeMap: Record<string, { code: string; flag: string }> = {
  Nigeria: { code: "ng", flag: "🇳🇬" },
  Kenya: { code: "ke", flag: "🇰🇪" },
  Ghana: { code: "gh", flag: "🇬🇭" },
  Egypt: { code: "eg", flag: "🇪🇬" },
  "South Africa": { code: "za", flag: "🇿🇦" },
  Uganda: { code: "ug", flag: "🇺🇬" },
};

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
    const { id: idParam, cursor, limit, search: parsedSearch, category: parsedCategory, country } = parsedPage.data;
    const statusParam = searchParams.get("status");
    const searchParam = parsedSearch?.toLowerCase();
    const isPublicQuery = !statusParam || statusParam.toUpperCase() === "APPROVED";

    if (!isPublicQuery) {
      const authResult = await requireAdminApi();
      if ("error" in authResult) return authResult.error;
    }

    const whereClause: Record<string, unknown> = {};

    if (idParam) {
      whereClause.id = idParam;
    }

    if (statusParam && statusParam !== "ALL") {
      whereClause.status = statusParam.toUpperCase();
    } else if (!statusParam) {
      whereClause.status = "APPROVED";
    }

    if (parsedCategory && parsedCategory !== "ALL") {
      whereClause.category = { contains: parsedCategory, mode: "insensitive" };
    }

    if (country) {
      whereClause.country = { contains: country, mode: "insensitive" };
    }

    if (searchParam) {
      whereClause.OR = [
        { title: { contains: searchParam, mode: "insensitive" } },
        { seller: { contains: searchParam, mode: "insensitive" } },
        { description: { contains: searchParam, mode: "insensitive" } },
        { country: { contains: searchParam, mode: "insensitive" } },
      ];
    }

    try {
      const products = await prisma.africaProduct.findMany({
        where: whereClause,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        cursor: cursor && !idParam ? { id: cursor } : undefined,
        skip: cursor && !idParam ? 1 : 0,
        take: idParam ? 1 : limit + 1,
        select: {
          id: true,
          legacyId: true,
          title: true,
          price: true,
          category: true,
          country: true,
          countryCode: true,
          flag: true,
          image: true,
          seller: true,
          productUrl: true,
          moq: true,
          description: true,
          isLatest: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      const mappedProducts = products.map((p) => ({
        ...p,
        contact: p.productUrl || "0904944444",
      }));

      const { page, pagination } = getPageInfo(mappedProducts, idParam ? 1 : limit);
      return NextResponse.json(
        {
          products: page,
          total: page.length,
          pagination: idParam ? { limit: 1, hasMore: false, nextCursor: null } : pagination,
          source: "DATABASE",
        },
        { status: 200 },
      );
    } catch (dbErr) {
      console.warn("AfricaProduct DB Query Error:", dbErr);
      return NextResponse.json({ products: [], total: 0, source: "DATABASE_EMPTY" }, { status: 200 });
    }
  } catch (err) {
    console.error("Error in GET /api/admin/africa-products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json();
    const normalizedStatus = String(body.status || "APPROVED").toUpperCase();

    const title = (body.title || body.productName || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Product Title is required" }, { status: 400 });
    }

    const country = body.country || body.destination || "Nigeria";
    const countryMeta = countryCodeMap[country] || { code: "ng", flag: "🌍" };
    const contact = (body.contact || body.phone || body.productUrl || "").trim();

    const created = await prisma.africaProduct.create({
      data: {
        title,
        price: body.price || "Contact for Price",
        priceAmount: parsePriceAmount(body.price),
        category: body.category || "Agriculture",
        country,
        countryCode: body.countryCode || countryMeta.code,
        flag: body.flag || countryMeta.flag,
        image: body.image || body.imageUrl || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
        seller: body.seller || body.sellerCompany || "African Artisan",
        productUrl: contact || body.productUrl || null,
        moq: body.moq || null,
        description: body.description || null,
        status:
          normalizedStatus === "PENDING" ? "PENDING" : normalizedStatus === "REJECTED" ? "REJECTED" : "APPROVED",
      },
    });

    return NextResponse.json(
      { product: { ...created, contact: created.productUrl || "0904944444" }, message: "Africa Product created successfully" },
      { status: 201 },
    );
  } catch (err: unknown) {
    console.error("Error in POST /api/admin/africa-products:", err);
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

    const rawBody = await request.json();
    const parsedBody = africaProductPatchSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Invalid Africa product update", details: parsedBody.error.flatten() },
        { status: 400 },
      );
    }
    const { id, status, title, price, category, country, countryCode, flag, seller, moq, image, description, productUrl, isLatest } =
      parsedBody.data;

    const contact = (rawBody.contact || rawBody.phone || productUrl || "").trim();

    const updated = await prisma.africaProduct.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(title && { title }),
        ...(price && { price, priceAmount: parsePriceAmount(price) }),
        ...(category && { category }),
        ...(country && { country }),
        ...(countryCode && { countryCode }),
        ...(flag !== undefined && { flag }),
        ...(seller && { seller }),
        ...(moq !== undefined && { moq }),
        ...(image && { image }),
        ...(description !== undefined && { description }),
        ...(contact ? { productUrl: contact } : productUrl !== undefined ? { productUrl } : {}),
        ...(isLatest !== undefined && { isLatest }),
      },
    });

    if (isLatest !== undefined) revalidateTag(HOMEPAGE_CACHE_TAGS.products, "max");

    return NextResponse.json({ product: { ...updated, contact: updated.productUrl || "0904944444" }, message: "Africa product updated" }, { status: 200 });
  } catch (err) {
    console.error("Error in PATCH /api/admin/africa-products:", err);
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

    await prisma.africaProduct.delete({ where: { id: String(id) } });

    return NextResponse.json({ message: "Africa product deleted from database" }, { status: 200 });
  } catch (err) {
    console.error("Error in DELETE /api/admin/africa-products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
