import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { UNLIMITED_THRESHOLD, getBuyerAccessLevel } from "@/lib/buyer-access";

/** Exactly one product reference must be supplied on write. */
function pickProductRef(refs: {
  b2bProductId?: string | null;
  localProductId?: string | null;
  africaProductId?: string | null;
}) {
  const supplied = [refs.b2bProductId, refs.localProductId, refs.africaProductId].filter(Boolean);
  if (supplied.length !== 1) return null;
  return {
    ...(refs.b2bProductId ? { b2bProductId: refs.b2bProductId } : {}),
    ...(refs.localProductId ? { localProductId: refs.localProductId } : {}),
    ...(refs.africaProductId ? { africaProductId: refs.africaProductId } : {}),
  };
}

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const access = await getBuyerAccessLevel(session.user.id);
  if (!access.canSaveProducts) {
    return NextResponse.json(
      {
        error: "Your buyer package does not include saved products.",
        code: "BUYER_SAVE_PRODUCTS_REQUIRED",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const b2bProductId = searchParams.get("b2bProductId");
  const localProductId = searchParams.get("localProductId");
  const africaProductId = searchParams.get("africaProductId");

  // Single-product check mode: used by the save/heart button when it is
  // rendered outside a SavedProductsProvider (e.g. a lone product page).
  if (b2bProductId || localProductId || africaProductId) {
    const existing = await prisma.savedProduct.findFirst({
      where: {
        userId: session.user.id,
        ...(b2bProductId ? { b2bProductId } : {}),
        ...(localProductId ? { localProductId } : {}),
        ...(africaProductId ? { africaProductId } : {}),
      },
      select: { id: true },
    });
    return NextResponse.json({ saved: !!existing, savedProductId: existing?.id ?? null });
  }

  // Full list mode: used by the buyer dashboard's Saved Products section and
  // by SavedProductsProvider to hydrate every heart on a page in one request.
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
      africaProduct: {
        select: { id: true, title: true, price: true, image: true, category: true, country: true, status: true },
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
  const productRef = pickProductRef({
    b2bProductId: body?.b2bProductId,
    localProductId: body?.localProductId,
    africaProductId: body?.africaProductId,
  });

  if (!productRef) {
    return NextResponse.json(
      { error: "Provide exactly one of b2bProductId, localProductId, or africaProductId." },
      { status: 400 }
    );
  }

  // Nullable columns make the @@unique constraints non-enforcing (Postgres
  // treats NULLs as distinct), so guard against duplicates explicitly.
  const existing = await prisma.savedProduct.findFirst({
    where: { userId: session.user.id, ...productRef },
  });
  if (existing) {
    return NextResponse.json({ saved: true, savedProductId: existing.id });
  }

  // Wishlist size is a per-package entitlement (lib/buyer-access.ts). Checked
  // after the duplicate guard so re-saving an already-saved product at the cap
  // stays a no-op rather than an error.
  const { canSaveProducts, maxSavedProducts, savedProductsUsed } =
    await getBuyerAccessLevel(session.user.id);
  if (!canSaveProducts) {
    return NextResponse.json(
      {
        error: "Your buyer package does not include saved products.",
        code: "BUYER_SAVE_PRODUCTS_REQUIRED",
      },
      { status: 403 }
    );
  }
  if (maxSavedProducts < UNLIMITED_THRESHOLD && savedProductsUsed >= maxSavedProducts) {
    return NextResponse.json(
      {
        error: `Your Saved Products limit is ${maxSavedProducts}. Remove one, or choose a package with a higher limit.`,
        code: "SAVED_PRODUCT_LIMIT_REACHED",
      },
      { status: 409 }
    );
  }

  const created = await prisma.savedProduct.create({
    data: { userId: session.user.id, ...productRef },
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
  const africaProductId = searchParams.get("africaProductId");

  if (!id && !b2bProductId && !localProductId && !africaProductId) {
    return NextResponse.json(
      { error: "id, b2bProductId, localProductId, or africaProductId is required." },
      { status: 400 }
    );
  }

  await prisma.savedProduct.deleteMany({
    where: {
      userId: session.user.id,
      ...(id ? { id } : {}),
      ...(b2bProductId ? { b2bProductId } : {}),
      ...(localProductId ? { localProductId } : {}),
      ...(africaProductId ? { africaProductId } : {}),
    },
  });

  return NextResponse.json({ saved: false });
}
