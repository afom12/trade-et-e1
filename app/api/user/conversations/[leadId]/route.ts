import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { resolveLeadThreadAccess } from "@/lib/lead-thread-access";
import { conversationVisibilitySchema } from "@/lib/validation/conversation";

type RouteContext = { params: Promise<{ leadId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;

  const { leadId } = await context.params;
  const parsed = conversationVisibilitySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid action." }, { status: 400 });
  }

  const access = await resolveLeadThreadAccess(leadId, authResult.session.user);
  if (!access || access.role === "ADMIN") {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const hiddenAt = parsed.data.action === "HIDE" ? new Date() : null;
  await prisma.$transaction([
    prisma.conversationParticipantState.upsert({
      where: { leadId_userId: { leadId, userId: authResult.session.user.id } },
      create: { leadId, userId: authResult.session.user.id, hiddenAt },
      update: { hiddenAt },
    }),
    prisma.conversationAuditEvent.create({
      data: {
        leadId,
        action: parsed.data.action === "HIDE" ? "USER_HIDDEN" : "USER_RESTORED",
        metadata: { actorUserId: authResult.session.user.id },
      },
    }),
  ]);

  return NextResponse.json({ success: true, hidden: Boolean(hiddenAt) });
}
