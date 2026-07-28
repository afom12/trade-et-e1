import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { leadThreadReplySchema } from "@/lib/validation/lead";
import { resolveLeadThreadAccess, resolveReplyRecipient } from "@/lib/lead-thread-access";
import { sendTransactionalEmail } from "@/lib/email/send";
import { leadReplyEmail } from "@/lib/email/templates";

type RouteContext = { params: Promise<{ leadId: string }> };

/** Replies written by anyone other than the viewer, i.e. what counts as "incoming". */
function incomingAuthorTypes(role: "BUYER" | "SELLER" | "ADMIN") {
  return role === "BUYER"
    ? (["SELLER", "ADMIN"] as const)
    : (["BUYER"] as const);
}

export async function GET(_request: Request, context: RouteContext) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { leadId } = await context.params;

  const access = await resolveLeadThreadAccess(leadId, session.user);
  if (!access) {
    return NextResponse.json({ error: "Forbidden. You don't have access to this request." }, { status: 403 });
  }

  const replies = await prisma.leadReply.findMany({
    where: { leadId },
    orderBy: { createdAt: "asc" },
    include: {
      authorUser: { select: { id: true, name: true } },
      authorCompany: { select: { id: true, displayName: true } },
    },
  });

  // Opening the thread marks the other party's messages as read.
  await prisma.leadReply.updateMany({
    where: {
      leadId,
      readAt: null,
      authorType: { in: [...incomingAuthorTypes(access.role)] },
    },
    data: { readAt: new Date() },
  });

  return NextResponse.json({
    role: access.role,
    // Tells the seller UI whether a reply can actually reach this buyer.
    canReply: Boolean(resolveReplyRecipient(access, access.role)) || access.role === "BUYER",
    replies,
  });
}

export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { leadId } = await context.params;

  const access = await resolveLeadThreadAccess(leadId, session.user);
  if (!access) {
    return NextResponse.json({ error: "Forbidden. You don't have access to this request." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = leadThreadReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid message." }, { status: 400 });
  }

  const recipient = resolveReplyRecipient(access, access.role);

  // A seller replying to an anonymous lead that left no email address has no
  // way to reach the buyer — refuse rather than store a message nobody sees.
  if (access.role !== "BUYER" && !recipient && !access.lead.userId) {
    return NextResponse.json(
      { error: "This buyer left no email address. Please contact them by phone instead." },
      { status: 422 }
    );
  }

  const reply = await prisma.leadReply.create({
    data: {
      leadId,
      authorType: access.role,
      authorUserId: session.user.id,
      authorCompanyId: access.role === "SELLER" ? access.sellerCompany?.id ?? null : null,
      body: parsed.data.body,
    },
    include: {
      authorUser: { select: { id: true, name: true } },
      authorCompany: { select: { id: true, displayName: true } },
    },
  });

  // A seller responding means the conversation has started — reflect that in
  // the lead's status so it stops showing as an untouched NEW request.
  if (access.role === "SELLER") {
    await prisma.lead.updateMany({
      where: { id: leadId, status: "NEW" },
      data: { status: "CONTACTED" },
    });
  }

  if (recipient) {
    const senderName =
      access.role === "SELLER"
        ? access.sellerCompany?.displayName ?? "The supplier"
        : access.role === "ADMIN"
          ? "TradeEthiopia"
          : access.lead.user?.name ?? access.lead.name;

    const { subject, html } = leadReplyEmail({
      audience: recipient.audience,
      senderName,
      itemRequested: access.lead.itemRequested,
      message: parsed.data.body,
    });

    sendTransactionalEmail({ to: recipient.email, subject, html, kind: "lead.reply" });
  }

  return NextResponse.json({ reply }, { status: 201 });
}
