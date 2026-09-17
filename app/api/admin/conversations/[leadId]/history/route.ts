import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { adminConversationReviewSchema } from "@/lib/validation/conversation";

type RouteContext = { params: Promise<{ leadId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const parsed = adminConversationReviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "A review reason is required." }, { status: 400 });
  }

  const { leadId } = await context.params;
  const conversation = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      replies: {
        orderBy: { createdAt: "asc" },
        include: {
          authorUser: { select: { id: true, name: true } },
          authorCompany: { select: { id: true, displayName: true } },
          revisions: { orderBy: { createdAt: "asc" } },
        },
      },
      participantStates: {
        select: { userId: true, hiddenAt: true, archivedAt: true, lastReadAt: true },
      },
    },
  });
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  await prisma.conversationAuditEvent.create({
    data: {
      leadId,
      adminUserId: authResult.session.user.id,
      action: "ADMIN_VIEWED",
      reason: parsed.data.reason,
    },
  });

  return NextResponse.json({ conversation });
}
