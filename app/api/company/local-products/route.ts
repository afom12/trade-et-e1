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

  const products = await prisma.localProduct.findMany({
    where: { companyId, track: "B2B_WHOLESALE" },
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
  if (!body.title || !body.contact || !body.category) {
    return NextResponse.json({ error: "Title, category, and contact phone are required." }, { status: 400 });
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
  if (track !== "LOCAL_B2B") {
    return NextResponse.json({ error: "Only Local B2B companies can list here." }, { status: 400 });
  }

  const activeCount = await prisma.localProduct.count({
    where: { companyId, track: "B2B_WHOLESALE", status: { in: ["APPROVED", "PENDING"] } },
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

  const created = await prisma.localProduct.create({
    data: {
      track: "B2B_WHOLESALE",
      title: String(body.title).trim(),
      subtitle: body.subtitle || null,
      description: body.description || null,
      brand: body.brand || null,
      category: String(body.category).trim(),
      district: body.district || null,
      city: body.city || "Addis Ababa",
      region: body.region || "Addis Ababa",
      condition: body.condition || "Brand New",
      price: body.price || "Inquire Bulk Quote",
      moq: body.moq || null,
      unit: body.unit || null,
      image: body.image || "",
      contact: String(body.contact).trim(),
      email: body.email || company.email || null,
      sellerCompany: company.displayName,
      isVerified: false,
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

  const existing = await prisma.localProduct.findUnique({ where: { id } });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Listing not found for this company." }, { status: 404 });
  }

  const { title, subtitle, description, brand, category, district, price, moq, unit, contact, email, image, condition } = body;

  const updated = await prisma.localProduct.update({
    where: { id },
    data: {
      ...(title && { title: String(title).trim() }),
      ...(subtitle !== undefined && { subtitle }),
      ...(description !== undefined && { description }),
      ...(brand !== undefined && { brand }),
      ...(category && { category: String(category).trim() }),
      ...(district !== undefined && { district }),
      ...(price !== undefined && { price }),
      ...(moq !== undefined && { moq }),
      ...(unit !== undefined && { unit }),
      ...(contact && { contact: String(contact).trim() }),
      ...(email !== undefined && { email }),
      ...(image !== undefined && { image }),
      ...(condition !== undefined && { condition }),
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

  const existing = await prisma.localProduct.findUnique({ where: { id } });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Listing not found for this company." }, { status: 404 });
  }

  await prisma.localProduct.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
