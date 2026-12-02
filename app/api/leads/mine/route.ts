import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const trackParam = searchParams.get("track");
  const validTrack =
    trackParam === "international_b2b" || trackParam === "local_ecommerce" || trackParam === "global"
      ? trackParam
      : undefined;

  const leads = await prisma.lead.findMany({
    where: {
      userId: session.user.id,
      ...(validTrack ? { track: validTrack } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      targetCompany: { select: { id: true, displayName: true } },
      b2bProduct: { select: { id: true, productName: true, slug: true } },
      localProduct: { select: { id: true, title: true, slug: true } },
      africaProduct: { select: { id: true, title: true } },
      _count: { select: { replies: true } },
      // Unread here means: sent by the supplier/admin and not yet read by the buyer.
      replies: {
        where: { readAt: null, authorType: { in: ["SELLER", "ADMIN"] } },
        select: { id: true },
      },
    },
  });

  const shaped = leads.map(({ replies, _count, ...lead }) => ({
    ...lead,
    replyCount: _count.replies,
    unreadCount: replies.length,
  }));

  return NextResponse.json({ leads: shaped });
}
