import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const b2bProductId = searchParams.get("b2bProductId");
  const localProductId = searchParams.get("localProductId");

  // Single-product check mode: used by the save/heart button on product pages.
  if (b2bProductId || localProductId) {
    const existing = await prisma.savedProduct.findFirst({
      where: {
        userId: session.user.id,
        ...(b2bProductId ? { b2bProductId } : {}),
        ...(localProductId ? { localProductId } : {}),
      },
      select: { id: true },
    });
    return NextResponse.json({ saved: !!existing, savedProductId: existing?.id ?? null });
  }

  // Full list mode: used by the buyer dashboard's Saved Products section.
  const saved = await prisma.savedProduct.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      b2bProduct: {
        select: { id: true, productName: true, slug: true, price: true, image: true, companyId: true, status: true },
      },
      localProduct: {
        select: { id: true, title: true, slug: true, price: true, image: true, companyId: true, status: true },
      },
    },
  });

  return NextResponse.json({ saved });
}

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const b2bProductId = body?.b2bProductId as string | undefined;
  const localProductId = body?.localProductId as string | undefined;

  if (!b2bProductId && !localProductId) {
    return NextResponse.json({ error: "b2bProductId or localProductId is required." }, { status: 400 });
  }
  if (b2bProductId && localProductId) {
    return NextResponse.json({ error: "Provide only one of b2bProductId or localProductId." }, { status: 400 });
  }

  const existing = await prisma.savedProduct.findFirst({
    where: {
      userId: session.user.id,
      ...(b2bProductId ? { b2bProductId } : {}),
      ...(localProductId ? { localProductId } : {}),
    },
  });
  if (existing) {
    return NextResponse.json({ saved: true, savedProductId: existing.id });
  }

  const created = await prisma.savedProduct.create({
    data: { userId: session.user.id, b2bProductId, localProductId },
  });

  return NextResponse.json({ saved: true, savedProductId: created.id }, { status: 201 });
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const b2bProductId = searchParams.get("b2bProductId");
  const localProductId = searchParams.get("localProductId");

  if (!id && !b2bProductId && !localProductId) {
    return NextResponse.json({ error: "id, b2bProductId, or localProductId is required." }, { status: 400 });
  }

  await prisma.savedProduct.deleteMany({
    where: {
      userId: session.user.id,
      ...(id ? { id } : {}),
      ...(b2bProductId ? { b2bProductId } : {}),
      ...(localProductId ? { localProductId } : {}),
    },
  });

  return NextResponse.json({ saved: false });
}
