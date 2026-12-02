import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { companyInboxLeadFilter } from "@/lib/lead-routing";
import { getBuyerAccessLevel } from "@/lib/buyer-access";

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;
  const userId = session.user.id;

  try {
    const summaryOnly = new URL(request.url).searchParams.get("summary") === "1";
    if (summaryOnly) {
      const memberships = await prisma.companyMember.findMany({
        where: { userId, status: "ACTIVE" },
        select: { companyId: true },
      });
      const companyIds = memberships.map((membership) => membership.companyId);
      const hiddenFilter = { none: { userId, hiddenAt: { not: null as Date | null } } };
      const [buyingUnread, sellingUnread] = await Promise.all([
        prisma.leadReply.count({
          where: {
            readAt: null,
            authorType: { in: ["SELLER", "ADMIN"] },
            lead: { userId, participantStates: hiddenFilter },
          },
        }),
        companyIds.length === 0
          ? Promise.resolve(0)
          : prisma.leadReply.count({
              where: {
                readAt: null,
                authorType: "BUYER",
                lead: {
                  OR: companyIds.map((companyId) => companyInboxLeadFilter(companyId)),
                  participantStates: hiddenFilter,
                },
              },
            }),
      ]);
      return NextResponse.json(
        { success: true, totalUnread: buyingUnread + sellingUnread },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const buyerAccess = await getBuyerAccessLevel(userId);
    const buyerMessageTracks = buyerAccess.tracks
      .filter((track) => track.status === "ACTIVE" && track.canMessageSuppliers)
      .map((track) =>
        track.track === "INTERNATIONAL_B2B" ? "international_b2b" : "local_ecommerce"
      );

    // 1. Buying conversations, 2. this user's company memberships (for step
    // 3) — independent of each other, so fetched concurrently.
    const CONVERSATIONS_LIMIT = 200;
    const [buyingLeads, userMemberships] = await Promise.all([
      prisma.lead.findMany({
        // Conversation history remains visible even if a messaging entitlement
        // later expires. Reply authorization is enforced by the thread API.
        where: {
          userId,
          participantStates: { none: { userId, hiddenAt: { not: null } } },
        },
        orderBy: { createdAt: "desc" },
        take: CONVERSATIONS_LIMIT,
        include: {
          targetCompany: { select: { id: true, displayName: true, legalName: true } },
          b2bProduct: { select: { id: true, productName: true, slug: true } },
          localProduct: { select: { id: true, title: true, slug: true } },
          africaProduct: { select: { id: true, title: true } },
          _count: { select: { replies: true } },
          replies: {
            where: { readAt: null, authorType: { in: ["SELLER", "ADMIN"] } },
            select: { id: true },
          },
        },
      }),
      prisma.companyMember.findMany({
        where: { userId, status: "ACTIVE" },
        select: { companyId: true, company: { select: { displayName: true } } },
      }),
    ]);

    const shapedBuying = buyingLeads.map(({ replies, _count, ...lead }) => ({
      ...lead,
      conversationType: "BUYING" as const,
      replyCount: _count.replies,
      unreadCount: replies.length,
      counterpartyName: lead.targetCompany?.displayName || lead.targetCompany?.legalName || "Supplier",
    }));

    // 3. Selling conversations (inquiries received by companies user belongs
    // to) — needs userMemberships' companyIds, so it can't start until above.
    let shapedSelling: any[] = [];
    if (userMemberships.length > 0) {
      const companyIds = userMemberships.map((m) => m.companyId);

      const sellingLeads = await prisma.lead.findMany({
        where: {
          OR: companyIds.map((cId) => companyInboxLeadFilter(cId)),
          participantStates: { none: { userId, hiddenAt: { not: null } } },
        },
        orderBy: { createdAt: "desc" },
        take: CONVERSATIONS_LIMIT,
        include: {
          user: { select: { id: true, name: true, email: true } },
          targetCompany: { select: { id: true, displayName: true } },
          b2bProduct: { select: { id: true, productName: true, slug: true } },
          localProduct: { select: { id: true, title: true, slug: true } },
          africaProduct: { select: { id: true, title: true } },
          _count: { select: { replies: true } },
          replies: {
            where: { readAt: null, authorType: "BUYER" },
            select: { id: true },
          },
        },
      });

      shapedSelling = sellingLeads.map(({ replies, _count, ...lead }) => ({
        ...lead,
        conversationType: "SELLING" as const,
        replyCount: _count.replies,
        unreadCount: replies.length,
        counterpartyName: lead.user?.name || lead.name || lead.email || "Buyer",
      }));
    }

    const totalUnread =
      shapedBuying.reduce((sum, item) => sum + item.unreadCount, 0) +
      shapedSelling.reduce((sum, item) => sum + item.unreadCount, 0);

    return NextResponse.json({
      success: true,
      buying: shapedBuying,
      selling: shapedSelling,
      totalUnread,
      buyerMessagingActive: true,
    });
  } catch (error: any) {
    console.error("Error fetching user conversations:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
