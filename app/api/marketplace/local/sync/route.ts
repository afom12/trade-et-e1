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
      whereClause.location = { contains: parsedCity, mode: "insensitive" };
    }

    if (parsedSearch) {
      const q = parsedSearch.toLowerCase();
      whereClause.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { seller: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { location: { contains: q, mode: "insensitive" } },
      ];
    }

    const products = await prisma.localProduct.findMany({
      where: whereClause,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      cursor: cursor && !idParam ? { id: cursor } : undefined,
      skip: cursor && !idParam ? 1 : 0,
      take: idParam ? 1 : limit + 1,
    });

    const { page, pagination } = getPageInfo(products, idParam ? 1 : limit);
    return NextResponse.json(
      {
        products: page,
        total: page.length,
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
