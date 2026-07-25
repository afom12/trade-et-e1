import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyMember, requireCompanyManager } from "@/lib/company-membership";
import { FREE_TIER_LISTING_CAP, getCompanyAccessLevel, mapBusinessTrackToPackageTrack } from "@/lib/company-access";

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

  const products = await prisma.b2bProduct.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products });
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

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can create listings." },
      { status: 403 }
    );
  }

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const track = mapBusinessTrackToPackageTrack(company.businessTrack);
  if (track !== "INTERNATIONAL_B2B") {
    return NextResponse.json({ error: "Only International B2B companies can list here." }, { status: 400 });
  }

  const activeCount = await prisma.b2bProduct.count({
    where: { companyId, status: { in: ["APPROVED", "PENDING"] } },
  });
  const access = await getCompanyAccessLevel(companyId, track);
  if (activeCount >= access.maxListings) {
    return NextResponse.json(
      {
        error: access.hasActiveSubscription
          ? "You have reached your package's listing limit."
          : `Free accounts are limited to ${FREE_TIER_LISTING_CAP} active listings. Request a package to list more.`,
      },
      { status: 403 }
    );
  }

  const created = await prisma.b2bProduct.create({
    data: {
      productName: String(body.productName).trim(),
      description: body.description || null,
      quality: body.quality || "Standard",
      transaction: "SELLER_LISTING",
      categoryId: body.categoryId ? Number(body.categoryId) : 1,
      price: body.price || "",
      quantity: body.quantity || "1 container",
      destination: body.destination || "Djibouti Port",
      location: body.location || "Addis Ababa, Ethiopia",
      image: body.image || null,
      paymentTerm: body.paymentTerm || "LC / Escrow",
      contact: String(body.contact).trim(),
      email: body.email || company.email || null,
      isFeatured: false,
      packageTier: access.isFeaturedEligible ? "GOLD" : "FREE",
      status: "PENDING",
      userId: session.user.id,
      companyId,
    },
  });

  return NextResponse.json(
    { product: { ...created, legacyId: created.legacyId?.toString() ?? null } },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const { id, companyId } = body || {};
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

  const { productName, description, quality, price, quantity, contact, email, categoryId, destination, paymentTerm, image } = body;

  const updated = await prisma.b2bProduct.update({
    where: { id },
    data: {
      ...(productName && { productName: String(productName).trim() }),
      ...(description !== undefined && { description }),
      ...(quality !== undefined && { quality }),
      ...(price !== undefined && { price }),
      ...(quantity !== undefined && { quantity }),
      ...(contact && { contact: String(contact).trim() }),
      ...(email !== undefined && { email }),
      ...(categoryId && { categoryId: Number(categoryId) }),
      ...(destination !== undefined && { destination }),
      ...(paymentTerm !== undefined && { paymentTerm }),
      ...(image !== undefined && { image }),
      // Edits go back to PENDING for re-moderation unless already pending/rejected.
      ...(existing.status === "APPROVED" && { status: "PENDING" }),
    },
  });

  return NextResponse.json({ product: { ...updated, legacyId: updated.legacyId?.toString() ?? null } });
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
  return NextResponse.json({ success: true });
}
