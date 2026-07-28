import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyMember, getActiveCompanyMemberUserIds } from "@/lib/company-membership";
import { updateLeadStatusSchema } from "@/lib/validation/lead";
import { companyInboxLeadFilter, isCompanyLeadOwner } from "@/lib/lead-routing";

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get("companyId");
  const role = searchParams.get("role") === "buyer" ? "buyer" : "seller";
  const statusParam = searchParams.get("status");

  if (!companyId) {
    return NextResponse.json({ error: "companyId is required." }, { status: 400 });
  }

  const membership = await requireCompanyMember(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden. Not a member of this company." }, { status: 403 });
  }

  const statusFilter = statusParam && statusParam !== "ALL" ? { status: statusParam as never } : {};

  let leads;
  if (role === "seller") {
    // Incoming RFQs/inquiries directed at this company's listings. Matched by
    // listing ownership as well as targetCompanyId, so inquiries captured
    // before routing was derived server-side still reach the right supplier.
    leads = await prisma.lead.findMany({
      where: { ...companyInboxLeadFilter(companyId), ...statusFilter },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        b2bProduct: { select: { id: true, productName: true, slug: true } },
        localProduct: { select: { id: true, title: true, slug: true } },
        _count: { select: { replies: true } },
        // Unread here means: sent by the buyer and not yet read by this company.
        replies: {
          where: { readAt: null, authorType: "BUYER" },
          select: { id: true },
        },
      },
    });
  } else {
    // Outgoing requests this company's team members have sent as buyers.
    // requesterCompanyId isn't populated by public marketplace flows yet, so
    // fall back to attributing by team membership.
    const memberUserIds = await getActiveCompanyMemberUserIds(companyId);
    leads = await prisma.lead.findMany({
      where: {
        OR: [{ requesterCompanyId: companyId }, { userId: { in: memberUserIds } }],
        ...statusFilter,
      },
      orderBy: { createdAt: "desc" },
      include: {
        targetCompany: { select: { id: true, displayName: true } },
        b2bProduct: { select: { id: true, productName: true, slug: true } },
        localProduct: { select: { id: true, title: true, slug: true } },
        _count: { select: { replies: true } },
        // Unread here means: sent by the supplier/admin and not yet read by us.
        replies: {
          where: { readAt: null, authorType: { in: ["SELLER", "ADMIN"] } },
          select: { id: true },
        },
      },
    });
  }

  // Flatten the unread probe into a count so clients don't handle raw rows.
  const shaped = leads.map(({ replies, _count, ...lead }) => ({
    ...lead,
    replyCount: _count.replies,
    unreadCount: replies.length,
  }));

  return NextResponse.json({ leads: shaped });
}

export async function PATCH(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const companyId = body?.companyId;
  const leadId = body?.id;
  if (!companyId || typeof companyId !== "string" || !leadId || typeof leadId !== "string") {
    return NextResponse.json({ error: "companyId and id are required." }, { status: 400 });
  }

  const membership = await requireCompanyMember(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden. Not a member of this company." }, { status: 403 });
  }

  // Ownership must mirror companyInboxLeadFilter — anything the inbox shows has
  // to be actionable, including leads routed via listing ownership alone.
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: {
      id: true,
      targetCompanyId: true,
      b2bProduct: { select: { companyId: true } },
      localProduct: { select: { companyId: true } },
    },
  });
  if (!lead || !isCompanyLeadOwner(lead, companyId)) {
    return NextResponse.json({ error: "Lead not found for this company." }, { status: 404 });
  }

  const parsed = updateLeadStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid status payload." }, { status: 400 });
  }

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
    },
  });

  return NextResponse.json({ lead: updated });
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get("companyId");
  const leadId = searchParams.get("id");

  if (!companyId || !leadId) {
    return NextResponse.json({ error: "companyId and id are required." }, { status: 400 });
  }

  const membership = await requireCompanyMember(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden. Not a member of this company." }, { status: 403 });
  }

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: {
      id: true,
      targetCompanyId: true,
      b2bProduct: { select: { companyId: true } },
      localProduct: { select: { companyId: true } },
    },
  });

  if (!lead || !isCompanyLeadOwner(lead, companyId)) {
    return NextResponse.json({ error: "Lead not found for this company." }, { status: 404 });
  }

  await prisma.lead.delete({ where: { id: leadId } });

  return NextResponse.json({ deleted: true });
}
