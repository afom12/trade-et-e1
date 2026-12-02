import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { servicePackageCreateSchema, servicePackageUpdateSchema } from "@/lib/validation/service-package";

function errorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : null;
}

export async function GET(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const track = searchParams.get("track");

  const packages = await prisma.servicePackage.findMany({
    where: {
      audience: "SELLER",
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
  if (parsed.data.audience !== "SELLER") {
    return NextResponse.json(
      { error: "Buyer packages are retired. Only seller packages can be created." },
      { status: 400 },
    );
  }

  const existing = await prisma.servicePackage.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) {
    return NextResponse.json({ error: "A package with this slug already exists." }, { status: 409 });
  }

  try {
    const created = await prisma.servicePackage.create({ data: parsed.data });
    return NextResponse.json({ package: created }, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating service package:", error);
    return NextResponse.json(
      { error: "Couldn't create the package. Refresh the page and try again." },
      { status: 500 }
    );
  }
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

  const existingPackage = await prisma.servicePackage.findUnique({
    where: { id },
    select: { audience: true },
  });
  if (!existingPackage) {
    return NextResponse.json({ error: `Package with ID "${id}" was not found in the database.` }, { status: 404 });
  }
  if (existingPackage.audience === "BUYER") {
    return NextResponse.json(
      { error: "Historical buyer packages are read-only because buyer monetization is retired." },
      { status: 410 },
    );
  }

  try {
    const updated = await prisma.servicePackage.update({ where: { id }, data });
    return NextResponse.json({ package: updated });
  } catch (error: unknown) {
    console.error("Error updating service package:", error);
    if (errorCode(error) === "P2025") {
      return NextResponse.json({ error: `Package with ID "${id}" was not found in the database.` }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Couldn't save the package. Refresh the page and try again." },
      { status: 500 }
    );
  }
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

  try {
    await prisma.servicePackage.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting service package:", error);
    return NextResponse.json({ error: "Failed to delete service package." }, { status: 500 });
  }
}
