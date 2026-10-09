import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { aviationSubmissionStatusSchema } from "@/lib/validation/aviation";

/** GET /api/admin/aviation/submissions — aviation enquiry queue for moderation. */
export async function GET(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const statusParam = new URL(request.url).searchParams.get("status");
  const status = aviationSubmissionStatusSchema.safeParse(statusParam);

  const [submissions, counts] = await Promise.all([
    prisma.aviationSubmission.findMany({
      where: status.success ? { status: status.data } : undefined,
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        listing: { select: { id: true, title: true, status: true } },
        publishedListing: { select: { id: true, title: true, status: true } },
      },
    }),
    prisma.aviationSubmission.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  return NextResponse.json({
    submissions,
    counts: Object.fromEntries(counts.map((row) => [row.status, row._count._all])),
  });
}
