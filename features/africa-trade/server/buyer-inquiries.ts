import prisma from "@/lib/prisma";
import { buildInquiriesWithQuotes, type InquiryWithQuotes } from "../lib/quote-comparison";

/**
 * The signed-in buyer's Africa Trade inquiries with any supplier quotations.
 * Scoped by `userId` inside the WHERE clause, so a buyer can only ever load
 * their own leads.
 */
export async function getBuyerAfricaInquiries(userId: string, limit = 50): Promise<InquiryWithQuotes[]> {
  const leads = await prisma.lead.findMany({
    where: {
      userId,
      OR: [{ marketplace: "AFRICA_TRADE" }, { africaProductId: { not: null } }],
    },
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(limit, 1), 100),
    select: {
      id: true,
      itemRequested: true,
      requestedAmount: true,
      createdAt: true,
      status: true,
      targetCompanyId: true,
      targetCompany: { select: { displayName: true } },
      replies: {
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          body: true,
          authorType: true,
          createdAt: true,
          authorCompany: { select: { displayName: true } },
        },
      },
    },
  });

  return buildInquiriesWithQuotes(
    leads.map((lead) => ({
      id: lead.id,
      itemRequested: lead.itemRequested,
      requestedAmount: lead.requestedAmount,
      createdAt: lead.createdAt,
      status: lead.status,
      supplierName: lead.targetCompany?.displayName ?? null,
      deliveredTo: lead.targetCompanyId ? "SUPPLIER_INBOX" : "TRADE_DESK",
      replies: lead.replies.map((reply) => ({
        id: reply.id,
        body: reply.body,
        authorType: reply.authorType,
        createdAt: reply.createdAt,
        supplierName: reply.authorCompany?.displayName ?? (reply.authorType === "ADMIN" ? "TradeEthiopia trade desk" : null),
      })),
    })),
  );
}
