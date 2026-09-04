import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getPageInfo, parseProductPageQuery } from "@/lib/validation/product-query";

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
    const { id: idParam, cursor, limit, search: parsedSearch, category: parsedCategory, city: parsedCity } = parsedPage.data;
    const whereClause: Record<string, unknown> = {
      status: "APPROVED",
    };

    if (idParam) {
      whereClause.id = idParam;
    }

    if (parsedCategory && parsedCategory !== "ALL") {
      whereClause.category = { contains: parsedCategory, mode: "insensitive" };
    }

    if (parsedCity && parsedCity !== "ALL" && parsedCity !== "All Locations") {
      whereClause.OR = [
        { city: { contains: parsedCity, mode: "insensitive" } },
        { district: { contains: parsedCity, mode: "insensitive" } },
        { region: { contains: parsedCity, mode: "insensitive" } },
      ];
    }

    if (parsedSearch) {
      const q = parsedSearch.toLowerCase();
      const searchFilters = [
        { title: { contains: q, mode: "insensitive" } },
        { sellerCompany: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
        { district: { contains: q, mode: "insensitive" } },
        { region: { contains: q, mode: "insensitive" } },
      ];
      whereClause.AND = whereClause.OR
        ? [{ OR: whereClause.OR }, { OR: searchFilters }]
        : [{ OR: searchFilters }];
      delete whereClause.OR;
    }

    const products = await prisma.localProduct.findMany({
      where: whereClause,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      cursor: cursor && !idParam ? { id: cursor } : undefined,
      skip: cursor && !idParam ? 1 : 0,
      take: idParam ? 1 : limit + 1,
    });

    const { page, pagination } = getPageInfo(products, idParam ? 1 : limit);
    const listings = page.map((product) => ({
      ...product,
      legacyId: product.legacyId?.toString() ?? null,
      location: [product.district, product.city].filter(Boolean).join(", ") || product.region || "Ethiopia",
      verifiedSeller: product.isVerified,
      postedBy: product.sellerCompany,
      description: product.description || product.subtitle || "",
    }));
    return NextResponse.json(
      {
        success: true,
        products: listings,
        listings,
        total: listings.length,
        pagination: idParam ? { limit: 1, hasMore: false, nextCursor: null } : pagination,
        source: "DATABASE",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Local products query error:", error);
    return NextResponse.json({ error: "Failed to fetch local products", source: "DATABASE" }, { status: 500 });
  }
}
