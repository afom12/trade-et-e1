import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { aviationSubmissionUpdateSchema } from "@/lib/validation/aviation";

/** PATCH /api/admin/aviation/submissions/:id — review status and internal notes. */
export async function PATCH(request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const { submissionId } = await context.params;

  const parsed = aviationSubmissionUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update." }, { status: 400 });
  }

  const existing = await prisma.aviationSubmission.findUnique({ where: { id: submissionId }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Submission not found." }, { status: 404 });

  const submission = await prisma.aviationSubmission.update({
    where: { id: submissionId },
    data: {
      ...(parsed.data.status
        ? { status: parsed.data.status, reviewedAt: new Date(), reviewedById: authResult.session.user.id }
        : {}),
      ...(parsed.data.adminNotes !== undefined ? { adminNotes: parsed.data.adminNotes || null } : {}),
    },
    include: {
      listing: { select: { id: true, title: true, status: true } },
      publishedListing: { select: { id: true, title: true, status: true } },
    },
  });

  return NextResponse.json({ submission });
}
