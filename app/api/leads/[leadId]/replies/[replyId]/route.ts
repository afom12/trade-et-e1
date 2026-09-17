import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { resolveLeadThreadAccess } from "@/lib/lead-thread-access";
import { editMessageSchema } from "@/lib/validation/conversation";
import { canEditMessage, isCommercialOfferBody } from "@/lib/message-edit-policy";

type RouteContext = { params: Promise<{ leadId: string; replyId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { leadId, replyId } = await context.params;

  const parsed = editMessageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid message." }, { status: 400 });

  const access = await resolveLeadThreadAccess(leadId, authResult.session.user);
  if (!access) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  const reply = await prisma.leadReply.findFirst({ where: { id: replyId, leadId } });
  if (!reply) return NextResponse.json({ error: "Message not found." }, { status: 404 });
  if (reply.authorUserId !== authResult.session.user.id) {
    return NextResponse.json({ error: "You can edit only messages you sent." }, { status: 403 });
  }
  if (!canEditMessage(reply.createdAt)) {
    return NextResponse.json({ error: "The 15-minute editing window has expired.", code: "EDIT_WINDOW_EXPIRED" }, { status: 409 });
  }
  if (isCommercialOfferBody(reply.body) || isCommercialOfferBody(parsed.data.body)) {
    return NextResponse.json({ error: "Formal quotations and accepted offers cannot be edited." }, { status: 409 });
  }
  if (reply.body === parsed.data.body) return NextResponse.json({ reply });

  const [, updated] = await prisma.$transaction([
    prisma.messageRevision.create({ data: { leadReplyId: reply.id, editorUserId: authResult.session.user.id, body: reply.body } }),
    prisma.leadReply.update({
      where: { id: reply.id },
      data: { body: parsed.data.body, editedAt: new Date() },
      include: {
        authorUser: { select: { id: true, name: true } },
        authorCompany: { select: { id: true, displayName: true } },
      },
    }),
  ]);

  return NextResponse.json({ reply: updated });
}
