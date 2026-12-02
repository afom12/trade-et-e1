import { NextResponse } from "next/server";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { recordPostUsage, withPostingLock } from "@/lib/marketplace-posting-access";
import { getLocalRetailAccess, retailPostingBlock } from "@/lib/local-retail-access";
import { isCompanyLocked, LOCKED_ACCOUNT_MESSAGE } from "@/lib/company-lock";

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/--+/g, "-")
    .trim()
    .slice(0, 80);
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `${base || "product"}-${randomSuffix}`;
}

const postClassifiedSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200, "Title is too long"),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000, "Description is too long"),
  category: z.string().trim().min(1, "Category is required"),
  subcategory: z.string().trim().optional().nullable(),
  price: z.string().trim().min(1, "Price is required"),
  currency: z.string().trim().default("ETB"),
  condition: z.string().trim().default("Used (Good)"),
  images: z.array(z.string().url("Invalid image URL")).min(1, "At least one photo is required").max(10, "Maximum 10 photos allowed"),
  region: z.string().trim().default("Addis Ababa"),
  city: z.string().trim().default("Addis Ababa"),
  district: z.string().trim().optional().nullable(),
  brand: z.string().trim().optional().nullable(),
  contact: z.string().trim().min(9, "Phone number must be at least 9 digits").max(25, "Phone number is too long"),
  sellerName: z.string().trim().min(2, "Seller name must be at least 2 characters").max(100),
  sellerCompany: z.string().trim().optional().nullable(),
});

/** Whether the signed-in user can post a Local Market retail ad right now. */
export async function GET() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;

  const membership = await prisma.companyMember.findFirst({
    where: { userId: authResult.session.user.id, status: "ACTIVE" },
    select: { companyId: true },
  });
  if (!membership) {
    return NextResponse.json({ hasCompany: false, canPost: false, used: 0, maxListings: 0, remaining: 0, reason: "SELLER_REQUIRED" });
  }
  const access = await getLocalRetailAccess(membership.companyId);
  const reason = !access.canPost ? "PACKAGE_REQUIRED" : access.remaining <= 0 ? "LISTING_LIMIT_REACHED" : null;
  return NextResponse.json({ hasCompany: true, ...access, reason });
}

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;

  const { session } = authResult;
  const userId = session.user.id;

  try {
    const json = await request.json();
    const parsed = postClassifiedSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Local Market retail ads are package-only: the seller's company needs an
    // active package covering LOCAL_SHOP, and its listing allowance caps the
    // live ads. This gate is independent from the Local B2B entitlement.
    const membership = await prisma.companyMember.findFirst({
      where: { userId, status: "ACTIVE" },
      include: {
        company: {
          select: {
            id: true,
            displayName: true,
            status: true,
            isTrustBadge: true,
          },
        },
      },
    });
    const company = membership?.company;
    if (!company) {
      return NextResponse.json(
        { error: "Create a seller workspace and buy a Local Market package to post retail ads.", code: "SELLER_REQUIRED" },
        { status: 403 }
      );
    }
    if (isCompanyLocked(company)) {
      return NextResponse.json({ error: LOCKED_ACCOUNT_MESSAGE, code: "SELLER_LOCKED" }, { status: 403 });
    }
    const isVerifiedSeller = company.status === "VERIFIED" || Boolean(company.isTrustBadge);

    // Calculate expiration (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const priceAmount = parsePriceAmount(data.price);
    const slug = generateSlug(data.title);

    // Serialized per company so parallel posts cannot exceed the allowance.
    const result = await withPostingLock(company.id, "LOCAL_SHOP", async (tx) => {
      const access = await getLocalRetailAccess(company.id, new Date(), tx);
      const blocked = retailPostingBlock(access);
      if (blocked) return { blocked, code: access.canPost ? "LISTING_LIMIT_REACHED" : "PACKAGE_REQUIRED" } as const;
      const product = await tx.localProduct.create({
        data: {
          title: data.title,
          description: data.description,
          category: data.category,
          subcategory: data.subcategory || null,
          brand: data.brand || null,
          condition: data.condition,
          price: data.price,
          priceAmount,
          currency: data.currency || "ETB",
          image: data.images[0],
          images: data.images,
          contact: data.contact,
          sellerPhone: data.contact,
          sellerName: data.sellerName || session.user.name || "Seller",
          sellerCompany: data.sellerCompany || company?.displayName || null,
          email: session.user.email || null,
          region: data.region,
          city: data.city,
          district: data.district || null,
          track: "B2C_RETAIL",
          marketplaces: ["LOCAL_SHOP"],
          status: "APPROVED",
          isVerified: isVerifiedSeller,
          userId,
          companyId: company.id,
          expiresAt,
          slug,
          viewCount: 0,
        },
      });
      // The slot stays used even if this ad is later archived, deleted or expires.
      await recordPostUsage(tx, {
        companyId: company.id, marketplace: "LOCAL_SHOP", productType: "LOCAL", productId: product.id, action: "CREATE", userId,
      });
      return { product } as const;
    });

    if (!result.product) {
      return NextResponse.json({ error: result.blocked, code: result.code }, { status: 403 });
    }
    const createdProduct = result.product;

    return NextResponse.json(
      {
        success: true,
        ad: {
          id: createdProduct.id,
          slug: createdProduct.slug,
          title: createdProduct.title,
          status: createdProduct.status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating classified ad:", error);
    return NextResponse.json(
      { error: "Failed to create ad. Please try again." },
      { status: 500 }
    );
  }
}
