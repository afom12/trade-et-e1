import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    const isDev = process.env.NODE_ENV === "development";

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const trackParam = searchParams.get("track"); // "B2B_WHOLESALE" or "B2C_RETAIL"
    const categoryParam = searchParams.get("category");
    const statusParam = searchParams.get("status");
    const searchParam = searchParams.get("search")?.toLowerCase().trim();

    const whereClause: Record<string, unknown> = {};

    if (trackParam && trackParam !== "ALL") {
      whereClause.track = trackParam.toUpperCase() === "B2B" ? "B2B_WHOLESALE" : trackParam.toUpperCase() === "B2C" ? "B2C_RETAIL" : trackParam.toUpperCase();
    }

    if (statusParam && statusParam !== "ALL") {
      whereClause.status = statusParam.toUpperCase();
    } else if (!statusParam) {
      // Public default: Only return APPROVED products
      whereClause.status = "APPROVED";
    }

    if (categoryParam && categoryParam !== "ALL") {
      whereClause.category = { contains: categoryParam, mode: "insensitive" };
    }

    if (searchParam) {
      whereClause.OR = [
        { title: { contains: searchParam, mode: "insensitive" } },
        { brand: { contains: searchParam, mode: "insensitive" } },
        { contact: { contains: searchParam, mode: "insensitive" } },
        { sellerCompany: { contains: searchParam, mode: "insensitive" } },
        { district: { contains: searchParam, mode: "insensitive" } },
      ];
    }

    try {
      const products = await prisma.localProduct.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ products, total: products.length, source: "DATABASE" }, { status: 200 });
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
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    const isDev = process.env.NODE_ENV === "development";

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    if (!body.title || !body.contact) {
      return NextResponse.json({ error: "Title and contact phone are required" }, { status: 400 });
    }

    const created = await prisma.localProduct.create({
      data: {
        title: body.title.trim(),
        subtitle: body.subtitle || null,
        track: body.track === "B2B_WHOLESALE" || body.track === "b2b" ? "B2B_WHOLESALE" : "B2C_RETAIL",
        brand: body.brand || null,
        category: body.category || "Electronics",
        district: body.district || "Bole",
        city: body.city || "Addis Ababa",
        condition: body.condition || "Brand New",
        price: body.price || "Contact for Price",
        currency: body.currency || "ETB",
        moq: body.moq || (body.track === "B2B_WHOLESALE" ? "10 quintals" : null),
        unit: body.unit || null,
        image: body.image || "/placeholder.png",
        contact: body.contact.trim(),
        email: body.email || null,
        sellerCompany: body.sellerCompany || null,
        status: body.status === "Pending" ? "PENDING" : body.status === "Rejected" ? "REJECTED" : "APPROVED",
        userId: session?.user?.id || null,
      },
    });

    return NextResponse.json({ product: created, message: "Local Product created successfully" }, { status: 201 });
  } catch (err) {
    console.error("Error in POST /api/admin/local-products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    const isDev = process.env.NODE_ENV === "development";

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, status, title, price, moq, track, contact, category, district } = body;

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }

    const dbStatus = status === "Approved" ? "APPROVED" : status === "Pending" ? "PENDING" : status === "Rejected" ? "REJECTED" : undefined;
    const dbTrack = track === "B2B_WHOLESALE" ? "B2B_WHOLESALE" : track === "B2C_RETAIL" ? "B2C_RETAIL" : undefined;

    const updated = await prisma.localProduct.update({
      where: { id: String(id) },
      data: {
        ...(dbStatus && { status: dbStatus }),
        ...(dbTrack && { track: dbTrack }),
        ...(title && { title }),
        ...(price && { price }),
        ...(moq !== undefined && { moq }),
        ...(contact && { contact }),
        ...(category && { category }),
        ...(district && { district }),
      },
    });

    return NextResponse.json({ product: updated, message: "Local product updated" }, { status: 200 });
  } catch (err) {
    console.error("Error in PATCH /api/admin/local-products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    const isDev = process.env.NODE_ENV === "development";

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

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
