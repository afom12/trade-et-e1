import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getPageInfo, parseProductPageQuery } from "@/lib/validation/product-query";
import { SELLER_NOT_LOCKED } from "@/lib/company-lock";
import { limitPublicSearch } from "@/lib/search-rate-limit";

export const dynamic = "force-dynamic";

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
      subcategory: parsedSubcategory,
      condition: parsedCondition,
      city: parsedCity,
      minPrice,
      maxPrice,
      verifiedOnly,
    } = parsedPage.data;

    // Public local-marketplace text search (search audit #7); browsing is not counted.
    if (parsedSearch) {
      const limited = await limitPublicSearch(request, "local-public-search");
      if (limited) return limited;
    }
    const trackParam = searchParams.get("track") || parsedPage.data.track;

    const whereClause: Record<string, unknown> = {
      status: "APPROVED",
    };

    const andConditions: Record<string, unknown>[] = [];

    if (idParam) {
      whereClause.id = idParam;
    }

    if (trackParam) {
      const normalizedTrack = trackParam.toUpperCase();
      if (normalizedTrack === "B2B_WHOLESALE" || normalizedTrack === "WHOLESALE" || normalizedTrack === "LOCAL_B2B") {
        whereClause.track = "B2B_WHOLESALE";
      } else if (normalizedTrack === "B2C_RETAIL" || normalizedTrack === "RETAIL" || normalizedTrack === "LOCAL_B2C") {
        whereClause.track = "B2C_RETAIL";
      }
    }

    if (parsedCategory && parsedCategory.toUpperCase() !== "ALL") {
      const catLower = parsedCategory.toLowerCase();
      const keywords: string[] = [];
      if (catLower.includes("fashion") || catLower.includes("apparel") || catLower.includes("clothing")) {
        keywords.push("Fashion", "Apparel", "Clothing");
      } else if (catLower.includes("agri") || catLower.includes("food") || catLower.includes("coffee")) {
        keywords.push("Agriculture", "Food", "Coffee");
      } else if (catLower.includes("furniture") || catLower.includes("decor") || catLower.includes("home")) {
        keywords.push("Furniture", "Decor", "Home");
      } else if (catLower.includes("vehicle") || catLower.includes("car")) {
        keywords.push("Vehicle", "Car", "Auto");
      } else if (catLower.includes("electronic") || catLower.includes("phone") || catLower.includes("tablet") || catLower.includes("laptop")) {
        keywords.push("Electronic", "Phone", "Computer");
      } else if (catLower.includes("real estate") || catLower.includes("housing") || catLower.includes("property")) {
        keywords.push("Real Estate", "Housing", "Property");
      } else if (catLower.includes("beauty") || catLower.includes("personal")) {
        keywords.push("Beauty", "Personal");
      } else if (catLower.includes("health") || catLower.includes("wellness")) {
        keywords.push("Health", "Wellness");
      } else if (catLower.includes("baby") || catLower.includes("kid") || catLower.includes("toy")) {
        keywords.push("Baby", "Kid", "Toy");
      } else if (catLower.includes("sport") || catLower.includes("outdoor")) {
        keywords.push("Sport", "Outdoor");
      } else if (catLower.includes("job") || catLower.includes("service")) {
        keywords.push("Job", "Service");
      } else if (catLower.includes("appliance")) {
        keywords.push("Appliance");
      } else {
        keywords.push(parsedCategory);
      }

      andConditions.push({
        OR: keywords.map((k) => ({
          category: { contains: k, mode: "insensitive" },
        })),
      });
    }

    if (parsedSubcategory && parsedSubcategory !== "ALL") {
      andConditions.push({
        OR: [
          { subcategory: { contains: parsedSubcategory, mode: "insensitive" } },
          { title: { contains: parsedSubcategory, mode: "insensitive" } },
          { description: { contains: parsedSubcategory, mode: "insensitive" } },
        ],
      });
    }

    if (parsedCondition && parsedCondition !== "ALL") {
      whereClause.condition = { contains: parsedCondition, mode: "insensitive" };
    }

    if (verifiedOnly) {
      whereClause.isVerified = true;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (minPrice !== undefined) priceFilter.gte = minPrice;
      if (maxPrice !== undefined) priceFilter.lte = maxPrice;
      whereClause.priceAmount = priceFilter;
    }

    if (parsedCity && parsedCity !== "ALL" && parsedCity !== "All Locations") {
      andConditions.push({
        OR: [
          { city: { contains: parsedCity, mode: "insensitive" } },
          { district: { contains: parsedCity, mode: "insensitive" } },
          { region: { contains: parsedCity, mode: "insensitive" } },
        ],
      });
    }

    if (parsedSearch) {
      const q = parsedSearch.toLowerCase();
      andConditions.push({
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { sellerCompany: { contains: q, mode: "insensitive" } },
          { brand: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { city: { contains: q, mode: "insensitive" } },
          { district: { contains: q, mode: "insensitive" } },
          { region: { contains: q, mode: "insensitive" } },
        ],
      });
    }

    // Listings of a seller locked by an admin are hidden.
    andConditions.push(SELLER_NOT_LOCKED);
    if (andConditions.length > 0) {
      whereClause.AND = andConditions;
    }

    const products = await prisma.localProduct.findMany({
      where: whereClause,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      cursor: cursor && !idParam ? { id: cursor } : undefined,
      skip: cursor && !idParam ? 1 : 0,
      take: idParam ? 1 : limit + 1,
    });

    const { page, pagination } = getPageInfo(products, idParam ? 1 : limit);
    const listings = page.map((product) => {
      const location = product.track === "B2B_WHOLESALE"
        ? product.district || product.city || product.region || "Ethiopia"
        : [product.district, product.city].filter(Boolean).join(", ") || product.region || "Ethiopia";

      return {
        ...product,
        legacyId: product.legacyId?.toString() ?? null,
        location,
        verifiedSeller: product.isVerified,
        postedBy: product.sellerCompany,
        description: product.description || product.subtitle || "",
      };
    });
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
