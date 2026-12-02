import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { adminUpdateCompanySchema } from "@/lib/validation/admin-company";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

type RouteContext = {
  params: Promise<{
    companyId: string;
  }>;
};

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { companyId } = await context.params;
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = adminUpdateCompanySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    // A lock is lifted through /lock, which also clears its reason, so the
    // status and the lock record never disagree.
    if (parsed.data.status !== undefined && existing.suspendedAt) {
      return NextResponse.json({ error: "Use Unlock seller to lift the lock." }, { status: 409 });
    }

    const updated = await prisma.company.update({
      where: { id: companyId },
      data: {
        ...(parsed.data.displayName !== undefined ? { displayName: parsed.data.displayName } : {}),
        ...(parsed.data.legalName !== undefined ? { legalName: parsed.data.legalName } : {}),
        ...(parsed.data.businessTrack !== undefined ? { businessTrack: parsed.data.businessTrack } : {}),
        ...(parsed.data.city !== undefined ? { city: parsed.data.city || null } : {}),
        ...(parsed.data.region !== undefined ? { region: parsed.data.region || null } : {}),
        ...(parsed.data.countryCode !== undefined ? { countryCode: parsed.data.countryCode.toUpperCase() } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
        ...(parsed.data.email !== undefined ? { email: parsed.data.email || null } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status as any } : {}),
        ...(parsed.data.isTrustBadge !== undefined ? { isTrustBadge: parsed.data.isTrustBadge } : {}),
      },
    });

    revalidateTag(HOMEPAGE_CACHE_TAGS.suppliers, "max");

    return NextResponse.json({ success: true, company: updated });
  } catch (error: any) {
    console.error("Error in PUT /api/admin/companies/[companyId]:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update company" },
      { status: 500 }
    );
  }
}

/**
 * Companies are never hard-deleted: removing one would erase its members,
 * documents, verification history and reviews, and orphan its products,
 * packages and payments. To take a company off the marketplace, lock it
 * (POST /api/admin/companies/{companyId}/lock), which is reversible.
 */
export async function DELETE(_request: Request, context: RouteContext) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { companyId } = await context.params;
  const exists = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } });
  if (!exists) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      error: "Companies cannot be deleted. Lock the seller instead to hide it from the marketplace; nothing is lost and it can be unlocked.",
      code: "COMPANY_DELETE_DISABLED",
    },
    { status: 409 },
  );
}
