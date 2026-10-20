import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { aviationListingUpdateSchema } from "@/lib/validation/aviation";

/**
 * PATCH /api/admin/aviation/listings/:id — edit or change status. Listings are
 * archived rather than deleted so enquiry history keeps its reference.
 */
export async function PATCH(request: Request, context: { params: Promise<{ listingId: string }> }) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const { listingId } = await context.params;

  const parsed = aviationListingUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update." }, { status: 400 });
  }

  const existing = await prisma.aviationListing.findUnique({
    where: { id: listingId },
    select: { id: true, approvedAt: true },
  });
  if (!existing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  const { status, ...fields } = parsed.data;
  const listing = await prisma.aviationListing.update({
    where: { id: listingId },
    data: {
      ...fields,
      ...(status ? { status } : {}),
      ...(status === "APPROVED" && !existing.approvedAt ? { approvedAt: new Date() } : {}),
    },
    include: {
      sourceSubmission: { select: { id: true, nameCompany: true, email: true, phone: true } },
      _count: { select: { enquiries: true } },
    },
  });

  return NextResponse.json({ listing });
}
