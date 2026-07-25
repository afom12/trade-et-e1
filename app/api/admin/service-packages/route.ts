import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { servicePackageCreateSchema, servicePackageUpdateSchema } from "@/lib/validation/service-package";

export async function GET(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const audience = searchParams.get("audience");
  const track = searchParams.get("track");

  const packages = await prisma.servicePackage.findMany({
    where: {
      ...(audience === "SELLER" || audience === "BUYER" ? { audience } : {}),
      ...(track === "INTERNATIONAL_B2B" || track === "LOCAL_B2B" ? { track } : {}),
    },
    orderBy: [{ audience: "asc" }, { track: "asc" }, { price: "asc" }],
    include: { _count: { select: { subscriptions: true } } },
  });

  return NextResponse.json({ packages });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const body = await request.json().catch(() => null);
  const parsed = servicePackageCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid package." }, { status: 400 });
  }

  const existing = await prisma.servicePackage.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) {
    return NextResponse.json({ error: "A package with this slug already exists." }, { status: 409 });
  }

  const created = await prisma.servicePackage.create({ data: parsed.data });
  return NextResponse.json({ package: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const body = await request.json().catch(() => null);
  const parsed = servicePackageUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update." }, { status: 400 });
  }
  const { id, ...data } = parsed.data;

  const updated = await prisma.servicePackage
    .update({ where: { id }, data })
    .catch(() => null);
  if (!updated) {
    return NextResponse.json({ error: "Package not found." }, { status: 404 });
  }

  return NextResponse.json({ package: updated });
}

export async function DELETE(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  const subscriptionCount = await prisma.userSubscription.count({ where: { packageId: id } });
  if (subscriptionCount > 0) {
    return NextResponse.json(
      { error: "This package has subscription history and can't be deleted. Deactivate it instead." },
      { status: 409 }
    );
  }

  await prisma.servicePackage.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ success: true });
}
