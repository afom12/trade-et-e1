import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import fs from "fs";
import path from "path";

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
  packageTier?: string;
  status: "Approved" | "Pending" | "Rejected";
  createdAt?: string;
  updatedAt?: string;
  marketplace?: string;
}

const JSON_FILE_PATH = path.join(process.cwd(), "files", "b2b-products.json");

function loadFallbackProducts(): B2BProductItem[] {
  try {
    if (fs.existsSync(JSON_FILE_PATH)) {
      const fileData = fs.readFileSync(JSON_FILE_PATH, "utf-8");
      const data = JSON.parse(fileData);
      return Array.isArray(data) ? data : [];
    }
  } catch (err) {
    console.error("Error reading b2b-products.json fallback:", err);
  }
  return [];
}

function saveFallbackProducts(products: B2BProductItem[]): boolean {
  try {
    fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(products, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Error writing b2b-products.json fallback:", err);
    return false;
  }
}

function deduplicateProducts<T extends { productName?: string | null; quality?: string | null; email?: string | null }>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const normName = (item.productName || "").trim().toLowerCase();
    const normQuality = (item.quality || "").trim().toLowerCase();
    const normEmail = (item.email || "").trim().toLowerCase();
    const key = `${normName}|${normQuality}|${normEmail}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

export async function GET(request: Request) {
  try {
    const isDev = process.env.NODE_ENV === "development";

    let session = null;
    try {
      const requestHeaders = await headers();
      session = await auth.api.getSession({
        headers: requestHeaders,
      });
    } catch (authErr) {
      console.warn("Auth getSession timeout in GET /api/admin/products:", authErr);
    }

    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get("category");
    const statusParam = searchParams.get("status");
    const featuredParam = searchParams.get("featured");
    const searchParam = searchParams.get("search")?.toLowerCase().trim();

    const isPublicQuery = !statusParam || statusParam.toUpperCase() === "APPROVED" || statusParam === "Approved";

    if (!session?.user?.id && !isDev && !isPublicQuery) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. Query PostgreSQL first
    try {
      const whereClause: Record<string, unknown> = {};

      if (statusParam && statusParam !== "ALL") {
        whereClause.status = statusParam.toUpperCase();
      } else if (!statusParam) {
        // Public default: Only return APPROVED products
        whereClause.status = "APPROVED";
      }

      if (featuredParam === "true") {
        whereClause.OR = [
          { isFeatured: true },
          { packageTier: { in: ["GOLD", "PLATINUM"] } },
        ];
      }

      if (categoryParam && categoryParam !== "ALL" && categoryParam !== "0") {
        whereClause.categoryId = Number(categoryParam);
      }

      if (searchParam) {
        whereClause.OR = [
          { productName: { contains: searchParam, mode: "insensitive" } },
          { quality: { contains: searchParam, mode: "insensitive" } },
          { contact: { contains: searchParam, mode: "insensitive" } },
          { email: { contains: searchParam, mode: "insensitive" } },
        ];
      }

      const dbProducts = await prisma.b2bProduct.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
      });

      if (dbProducts.length > 0) {
        const formatted = dbProducts.map((p) => ({
          id: p.id,
          productName: p.productName,
          quality: p.quality,
          transaction: p.transaction === "BUYER_RFQ" ? "Buyer" : "Seller",
          categoryId: p.categoryId,
          price: p.price,
          quantity: p.quantity,
          location: p.location,
          image: p.image,
          paymentTerm: p.paymentTerm,
          contact: p.contact,
          email: p.email,
          isFeatured: p.isFeatured,
          packageTier: p.packageTier,
          status: p.status === "APPROVED" ? "Approved" : p.status === "PENDING" ? "Pending" : "Rejected",
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
          marketplace: "b2b",
        }));
        const deduplicatedDB = deduplicateProducts(formatted);
        return NextResponse.json({ products: deduplicatedDB, total: deduplicatedDB.length, source: "DATABASE" }, { status: 200 });
      }
    } catch (dbErr) {
      console.warn("PostgreSQL query fallback to JSON file:", dbErr);
    }

    // 2. Fallback to JSON file dataset if DB table is unpopulated
    let products = loadFallbackProducts();

    if (categoryParam && categoryParam !== "ALL" && categoryParam !== "0") {
      products = products.filter((p) => String(p.categoryId) === String(categoryParam));
    }

    if (statusParam && statusParam !== "ALL") {
      products = products.filter((p) => p.status.toLowerCase() === statusParam.toLowerCase());
    }

    if (featuredParam === "true") {
      products = products.filter((p) => p.isFeatured || (p.packageTier && ["GOLD", "PLATINUM"].includes(p.packageTier.toUpperCase())));
    }

    if (searchParam) {
      products = products.filter(
        (p) =>
          p.productName.toLowerCase().includes(searchParam) ||
          (p.quality && p.quality.toLowerCase().includes(searchParam)) ||
          (p.contact && p.contact.toLowerCase().includes(searchParam)) ||
          (p.email && p.email.toLowerCase().includes(searchParam))
      );
    }

    const sortedProducts = [...products].sort((a, b) => Number(b.id) - Number(a.id));
    const deduplicatedJSON = deduplicateProducts(sortedProducts);
    return NextResponse.json({ products: deduplicatedJSON, total: deduplicatedJSON.length, source: "JSON_FILE" }, { status: 200 });
  } catch (err) {
    console.error("Error in GET /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const isDev = process.env.NODE_ENV === "development";

    let session = null;
    try {
      const requestHeaders = await headers();
      session = await auth.api.getSession({
        headers: requestHeaders,
      });
    } catch (authErr) {
      console.warn("Auth getSession timeout in POST /api/admin/products:", authErr);
    }

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body.productName || !body.contact) {
      return NextResponse.json({ error: "Product name and contact phone are required" }, { status: 400 });
    }

    // Save to PostgreSQL if available
    try {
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
          quantity: body.quantity || "1 container",
          destination: body.destination || "Djibouti Port",
          location: body.location || "Addis Ababa, Ethiopia",
          image: body.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
          paymentTerm: body.paymentTerm || "LC / Escrow",
          contact: body.contact.trim(),
          email: body.email || "customerservice@tradethiopia.com",
          isFeatured: Boolean(body.isFeatured),
          packageTier: body.packageTier || "FREE",
          status: body.status === "Pending" ? "PENDING" : body.status === "Rejected" ? "REJECTED" : "APPROVED",
          userId: session?.user?.id || null,
        },
      });

      return NextResponse.json({ product: created, message: "Product created in Database" }, { status: 201 });
    } catch (dbErr) {
      console.warn("DB Create fallback to JSON file:", dbErr);
    }

    // Fallback JSON File write
    const products = loadFallbackProducts();
    const newId = Date.now();
    const nowIso = new Date().toISOString();

    const newProduct: B2BProductItem = {
      id: newId,
      productName: body.productName.trim(),
      quality: body.quality || "Standard",
      transaction: body.transaction || "Seller",
      categoryId: body.categoryId ? Number(body.categoryId) : 1,
      price: body.price || "",
      quantity: body.quantity || "1 container",
      location: body.location || "Addis Ababa, Ethiopia",
      image: body.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
      contact: body.contact.trim(),
      email: body.email || "customerservice@tradethiopia.com",
      isFeatured: Boolean(body.isFeatured),
      packageTier: body.packageTier || "FREE",
      status: body.status || "Approved",
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    products.unshift(newProduct);
    saveFallbackProducts(products);

    return NextResponse.json({ product: newProduct, message: "Product created successfully" }, { status: 201 });
  } catch (err) {
    console.error("Error in POST /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const isDev = process.env.NODE_ENV === "development";

    let session = null;
    try {
      const requestHeaders = await headers();
      session = await auth.api.getSession({
        headers: requestHeaders,
      });
    } catch (authErr) {
      console.warn("Auth getSession timeout in PATCH /api/admin/products:", authErr);
    }

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, status, productName, quality, quantity, contact, email, categoryId, transaction, isFeatured, packageTier } = body;

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }

    // Try updating DB first
    try {
      const dbStatus = status === "Approved" ? "APPROVED" : status === "Pending" ? "PENDING" : status === "Rejected" ? "REJECTED" : undefined;
      const updated = await prisma.b2bProduct.update({
        where: { id: String(id) },
        data: {
          ...(dbStatus && { status: dbStatus }),
          ...(productName && { productName }),
          ...(quality !== undefined && { quality }),
          ...(quantity && { quantity }),
          ...(contact && { contact }),
          ...(email && { email }),
          ...(isFeatured !== undefined && { isFeatured: Boolean(isFeatured) }),
          ...(packageTier && { packageTier }),
          ...(categoryId && { categoryId: Number(categoryId) }),
          ...(transaction && { transaction: transaction === "Buyer" ? "BUYER_RFQ" : "SELLER_LISTING" }),
        },
      });
      return NextResponse.json({ product: updated, message: "Product updated in DB" }, { status: 200 });
    } catch (dbErr) {
      console.warn("DB Update fallback to JSON file:", dbErr);
    }

    // JSON File update fallback
    let products = loadFallbackProducts();
    const index = products.findIndex((p) => String(p.id) === String(id));

    if (index !== -1) {
      products[index] = {
        ...products[index],
        ...(status && { status }),
        ...(productName && { productName }),
        ...(quality !== undefined && { quality }),
        ...(quantity && { quantity }),
        ...(contact && { contact }),
        ...(email && { email }),
        ...(isFeatured !== undefined && { isFeatured: Boolean(isFeatured) }),
        ...(packageTier && { packageTier }),
        ...(categoryId && { categoryId: Number(categoryId) }),
        ...(transaction && { transaction }),
        updatedAt: new Date().toISOString(),
      };
      saveFallbackProducts(products);
      return NextResponse.json({ product: products[index], message: "Product updated in fallback" }, { status: 200 });
    }

    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  } catch (err) {
    console.error("Error in PATCH /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const isDev = process.env.NODE_ENV === "development";

    let session = null;
    try {
      const requestHeaders = await headers();
      session = await auth.api.getSession({
        headers: requestHeaders,
      });
    } catch (authErr) {
      console.warn("Auth getSession timeout in DELETE /api/admin/products:", authErr);
    }

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }

    try {
      await prisma.b2bProduct.delete({
        where: { id: String(id) },
      });
      return NextResponse.json({ message: "Product deleted from Database" }, { status: 200 });
    } catch (dbErr) {
      console.warn("DB Delete fallback to JSON file:", dbErr);
    }

    let products = loadFallbackProducts();
    products = products.filter((p) => String(p.id) !== String(id));
    saveFallbackProducts(products);

    return NextResponse.json({ message: "Product deleted successfully" }, { status: 200 });
  } catch (err) {
    console.error("Error in DELETE /api/admin/products:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
