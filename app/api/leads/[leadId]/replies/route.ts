import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { leadThreadReplySchema } from "@/lib/validation/lead";
import { resolveLeadThreadAccess, resolveReplyRecipient } from "@/lib/lead-thread-access";
import { sendTransactionalEmail } from "@/lib/email/send";
import { leadReplyEmail } from "@/lib/email/templates";
import { canBuyerMessageSuppliers } from "@/lib/buyer-access";
import { getCompanyAccessLevel, mapBusinessTrackToPackageTrack } from "@/lib/company-access";
import { createNotification, notifyCompanyMembers } from "@/features/notifications/server/notify";
import { getActiveCompanyMemberUserIds } from "@/lib/company-membership";
import { lockedCompanyError } from "@/lib/company-lock-actions";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { checkCommercialMessage, trustedQuotation } from "@/features/leads/lib/quotation-policy";

/** Messages per user per 10 minutes: generous for real negotiation, stops flooding (audit S3). */
const REPLY_RATE_LIMIT = 60;

type RouteContext = { params: Promise<{ leadId: string }> };

async function sellerHasLeadAccess(access: Awaited<ReturnType<typeof resolveLeadThreadAccess>>) {
  if (!access || access.role !== "SELLER" || !access.sellerCompany) return true;
  const track = mapBusinessTrackToPackageTrack(access.lead.track);
  if (!track) return false;
  const companyAccess = await getCompanyAccessLevel(access.sellerCompany.id, track);
  return companyAccess.canMessage;
}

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
  if (!(await sellerHasLeadAccess(access))) {
    return NextResponse.json(
      {
        role: access.role,
        replies: [],
        locked: true,
        canReply: false,
        replyBlockCode: "SELLER_MESSAGE_ACCESS_REQUIRED",
      }
    );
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

  const buyerCanMessage =
    access.role !== "BUYER" ||
    (await canBuyerMessageSuppliers(session.user.id, access.lead.track));

  return NextResponse.json({
    role: access.role,
    viewerUserId: session.user.id,
    // Tells the seller UI whether a reply can actually reach this buyer.
    canReply:
      buyerCanMessage &&
      (Boolean(resolveReplyRecipient(access, access.role)) || access.role === "BUYER"),
    replyBlockCode:
      access.role === "BUYER" && !buyerCanMessage
        ? "BUYER_MESSAGE_ACCESS_REQUIRED"
        : access.role !== "BUYER" &&
            !resolveReplyRecipient(access, access.role) &&
            !access.lead.userId
          ? "BUYER_EMAIL_REQUIRED"
          : null,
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
  if (!(await sellerHasLeadAccess(access))) {
    return NextResponse.json(
      { error: "An active package with lead access is required.", code: "LEAD_ACCESS_REQUIRED" },
      { status: 403 }
    );
  }

  // A locked seller's threads stay readable, but no message goes either way.
  if (access.role !== "ADMIN") {
    const locked = await lockedCompanyError(access.sellerCompany?.id, access.role === "SELLER" ? "seller" : "buyer");
    if (locked) return NextResponse.json(locked, { status: 403 });
  }

  const rateLimit = await consumeApiRateLimit({
    namespace: "lead-thread-reply",
    identity: getRequestIdentity(request, session.user.id),
    limit: REPLY_RATE_LIMIT,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "You are sending messages too quickly. Please wait a moment.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = leadThreadReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid message." }, { status: 400 });
  }

  // Quotation cards: only the supplier / trade desk quotes, only the buyer
  // counters or accepts, and an acceptance must name a real quotation from
  // the other side of this thread (audit D2).
  const offerQuoteIds = parsed.data.body.includes("<!--TRADE_ETHIOPIA_QUOTATION:")
    ? new Set(
        (
          await prisma.leadReply.findMany({
            where: { leadId, authorType: { in: ["SELLER", "ADMIN"] }, body: { contains: "<!--TRADE_ETHIOPIA_QUOTATION:" } },
            select: { body: true, authorType: true },
          })
        )
          .map((reply) => trustedQuotation(reply.body, reply.authorType))
          .filter((quote) => quote?.type === "QUOTATION")
          .map((quote) => quote!.quoteId),
      )
    : new Set<string>();
  const commercial = checkCommercialMessage(parsed.data.body, access.role, offerQuoteIds);
  if (!commercial.ok) {
    return NextResponse.json({ error: commercial.error, code: commercial.code }, { status: commercial.status });
  }

  if (
    access.role === "BUYER" &&
    !(await canBuyerMessageSuppliers(session.user.id, access.lead.track))
  ) {
    return NextResponse.json(
      {
        error: "Your buyer sourcing package does not include supplier messaging.",
        code: "BUYER_MESSAGE_ACCESS_REQUIRED",
      },
      { status: 403 }
    );
  }

  const recipient = resolveReplyRecipient(access, access.role);

  // A seller replying to an anonymous lead that left no email address has no
  // way to reach the buyer — refuse rather than store a message nobody sees.
  if (access.role !== "BUYER" && !recipient && !access.lead.userId) {
    return NextResponse.json(
      {
        error:
          "This is a guest inquiry with no linked account or email address. Please contact the buyer by phone.",
        code: "BUYER_EMAIL_REQUIRED",
      },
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

  // A fresh incoming message returns a thread previously hidden by its
  // recipient to that recipient's inbox. The sender's own hidden state is not
  // changed.
  const recipientUserIds =
    access.role === "BUYER" && access.sellerCompany
      ? await getActiveCompanyMemberUserIds(access.sellerCompany.id)
      : access.role !== "BUYER" && access.lead.userId
        ? [access.lead.userId]
        : [];
  if (recipientUserIds.length > 0) {
    await prisma.conversationParticipantState.updateMany({
      where: { leadId, userId: { in: recipientUserIds }, hiddenAt: { not: null } },
      data: { hiddenAt: null },
    });
  }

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

  // In-app notification, separate from `recipient` above (which is email-only)
  // since this needs a userId/company, not an email address.
  if (access.role === "BUYER" && access.sellerCompany) {
    notifyCompanyMembers(access.sellerCompany.id, {
      type: "LEAD_REPLY",
      title: `New message: ${access.lead.itemRequested}`,
      body: parsed.data.body,
      link: `/mydashboard/seller/leads-inbox?companyId=${access.sellerCompany.id}`,
    });
  } else if (access.role !== "BUYER" && access.lead.userId) {
    // Anonymous buyers (no account) have no userId to attach an in-app
    // notification to — email above remains their only channel, same
    // limitation `resolveReplyRecipient` already has.
    createNotification({
      userId: access.lead.userId,
      type: "LEAD_REPLY",
      title: `New reply: ${access.lead.itemRequested}`,
      body: parsed.data.body,
      link: "/mydashboard/buyer",
    });
  }

  return NextResponse.json({ reply }, { status: 201 });
}
