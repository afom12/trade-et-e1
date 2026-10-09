import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { aviationListingCreateSchema } from "@/lib/validation/aviation";

const listingInclude = {
  sourceSubmission: { select: { id: true, nameCompany: true, email: true, phone: true } },
  _count: { select: { enquiries: true } },
} as const;

/** GET /api/admin/aviation/listings — every aviation listing, any status. */
export async function GET() {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const listings = await prisma.aviationListing.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: listingInclude,
  });
  return NextResponse.json({ listings });
}

/**
 * POST /api/admin/aviation/listings — publish a curated listing, optionally
 * from a "List offer" submission. Publishing also approves that submission.
 */
export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const adminId = authResult.session.user.id;

  const parsed = aviationListingCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid listing." }, { status: 400 });
  }
  const { sourceSubmissionId, status, ...fields } = parsed.data;

  if (sourceSubmissionId) {
    const source = await prisma.aviationSubmission.findUnique({
      where: { id: sourceSubmissionId },
      select: { id: true, publishedListing: { select: { id: true } } },
    });
    if (!source) return NextResponse.json({ error: "Source submission not found." }, { status: 404 });
    if (source.publishedListing) {
      return NextResponse.json({ error: "This submission already has a listing." }, { status: 409 });
    }
  }

  const listing = await prisma.$transaction(async (tx) => {
    const created = await tx.aviationListing.create({
      data: {
        ...fields,
        status,
        approvedAt: status === "APPROVED" ? new Date() : null,
        createdById: adminId,
        sourceSubmissionId,
      },
      include: listingInclude,
    });
    if (sourceSubmissionId && status === "APPROVED") {
      await tx.aviationSubmission.update({
        where: { id: sourceSubmissionId },
        data: { status: "APPROVED", reviewedAt: new Date(), reviewedById: adminId },
      });
    }
    return created;
  });

  return NextResponse.json({ listing }, { status: 201 });
}
