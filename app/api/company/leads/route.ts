import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyMember, getActiveCompanyMemberUserIds } from "@/lib/company-membership";
import { updateLeadStatusSchema } from "@/lib/validation/lead";
import { companyInboxLeadFilter, isCompanyLeadOwner } from "@/lib/lead-routing";
import { getCompanyAccessLevel, mapBusinessTrackToPackageTrack } from "@/lib/company-access";

/** Protects against pathologically large inboxes until real pagination lands. */
const LEADS_LIST_LIMIT = 200;

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get("companyId");
  const role = searchParams.get("role") === "buyer" ? "buyer" : "seller";
  const statusParam = searchParams.get("status");
  // Which track's leads to show — a company can hold packages for both
  // tracks (see lib/company-access.ts), so the inbox needs to be told which
  // one it's looking at rather than assuming the company's native track.
  const productKindParam = searchParams.get("productKind");
  const productKind = productKindParam === "local" || productKindParam === "b2b" ? productKindParam : null;
  // Badge-only mode: counts, not full rows — see the seller branch below.
  const summaryOnly = searchParams.get("summary") === "1";

  if (!companyId) {
    return NextResponse.json({ error: "companyId is required." }, { status: 400 });
  }

  const membership = await requireCompanyMember(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden. Not a member of this company." }, { status: 403 });
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { businessTrack: true },
  });
  const packageTrack = productKind
    ? (productKind === "local" ? "LOCAL_B2B" : "INTERNATIONAL_B2B")
    : company
      ? mapBusinessTrackToPackageTrack(company.businessTrack)
      : null;
  const companyAccess = packageTrack
    ? await getCompanyAccessLevel(companyId, packageTrack)
    : null;

  const statusFilter = statusParam && statusParam !== "ALL" ? { status: statusParam as never } : {};
  const productKindFilter = productKind
    ? productKind === "local"
      ? { localProductId: { not: null } }
      // International B2B covers seller posts and Africa Trade catalogue
      // listings (both international_b2b); AND keeps the inbox OR intact.
      : { AND: [{ OR: [{ b2bProductId: { not: null } }, { africaProductId: { not: null } }] }] }
    : {};

  if (role === "seller") {
    // Lead access is a paid entitlement (ServicePackage.leadAccess) — without
    // it, sellers can list and get discovered but the inbox itself is gated,
    // same as maxListings gates listing count in b2b-products/local-products.
    const access = companyAccess;
    if (!access?.hasLeadAccess) {
      if (summaryOnly) {
        return NextResponse.json({ unreadMessages: 0, newRequests: 0, locked: true });
      }
      const message = access?.requestsExhausted
        ? "You've used all of your package's lead requests. Purchase a new package to keep receiving leads."
        : access?.hasActiveSubscription
          ? "Your current package does not include lead access. Upgrade to view incoming leads."
          : "Subscribe to a package with lead access to view incoming leads.";
      const protectedCount = await prisma.lead.count({
        where: { ...companyInboxLeadFilter(companyId), ...statusFilter },
      });
      return NextResponse.json(
        {
          leads: [],
          locked: true,
          protectedCount,
          message,
          code: access?.requestsExhausted ? "LEAD_REQUESTS_EXHAUSTED" : "LEAD_ACCESS_REQUIRED",
        }
      );
    }

    // Badge-only path (SupplierDashboardTopbar, mounted on every dashboard
    // page): two cheap counts instead of fetching every lead with its full
    // relations just to sum them client-side.
    if (summaryOnly) {
      const [unreadMessages, newRequests] = await Promise.all([
        prisma.leadReply.count({
          where: { readAt: null, authorType: "BUYER", lead: companyInboxLeadFilter(companyId) },
        }),
        prisma.lead.count({
          where: { ...companyInboxLeadFilter(companyId), status: "NEW" },
        }),
      ]);
      return NextResponse.json({ unreadMessages, newRequests, locked: false });
    }

    // Incoming RFQs/inquiries directed at this company's listings. Matched by
    // listing ownership as well as targetCompanyId, so inquiries captured
    // before routing was derived server-side still reach the right supplier.
    const leads = await prisma.lead.findMany({
      where: { ...companyInboxLeadFilter(companyId), ...statusFilter, ...productKindFilter },
      orderBy: { createdAt: "desc" },
      take: LEADS_LIST_LIMIT,
      include: {
        user: { select: { id: true, name: true, email: true } },
        b2bProduct: { select: { id: true, productName: true, slug: true } },
        localProduct: { select: { id: true, title: true, slug: true } },
        africaProduct: { select: { id: true, title: true } },
        _count: { select: { replies: true } },
        // Unread here means: sent by the buyer and not yet read by this company.
        replies: {
          where: { readAt: null, authorType: "BUYER" },
          select: { id: true },
        },
      },
    });

    return NextResponse.json({ leads: shapeLeads(leads) });
  }

  // Outgoing requests this company's team members have sent as buyers.
  // requesterCompanyId isn't populated by public marketplace flows yet, so
  // fall back to attributing by team membership.
  const memberUserIds = await getActiveCompanyMemberUserIds(companyId);
  const leads = await prisma.lead.findMany({
    where: {
      OR: [{ requesterCompanyId: companyId }, { userId: { in: memberUserIds } }],
      ...statusFilter,
    },
    orderBy: { createdAt: "desc" },
    take: LEADS_LIST_LIMIT,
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

  return NextResponse.json({ leads: shapeLeads(leads) });
}

type LeadWithReadProbe = {
  replies: { id: string }[];
  _count: { replies: number };
};

// Flattens the unread probe into a count so clients don't handle raw rows.
function shapeLeads<T extends LeadWithReadProbe>(leads: T[]) {
  return leads.map(({ replies, _count, ...lead }) => ({
    ...lead,
    replyCount: _count.replies,
    unreadCount: replies.length,
  }));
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

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { businessTrack: true },
  });
  const track = company ? mapBusinessTrackToPackageTrack(company.businessTrack) : null;
  const access = track ? await getCompanyAccessLevel(companyId, track) : null;
  if (!access?.hasLeadAccess) {
    return NextResponse.json(
      { error: "An active package with lead access is required.", code: "LEAD_ACCESS_REQUIRED" },
      { status: 403 }
    );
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

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { businessTrack: true },
  });
  const track = company ? mapBusinessTrackToPackageTrack(company.businessTrack) : null;
  const access = track ? await getCompanyAccessLevel(companyId, track) : null;
  if (!access?.hasLeadAccess) {
    return NextResponse.json(
      { error: "An active package with lead access is required.", code: "LEAD_ACCESS_REQUIRED" },
      { status: 403 }
    );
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
