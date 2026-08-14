import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { adminDemandActionSchema } from "@/lib/validation/demand";
import { sendTransactionalEmail } from "@/lib/email/send";
import { revalidateTag } from "next/cache";
import { B2B_MARKETPLACE_CACHE_TAGS } from "@/lib/b2b-marketplace-data";

/** Moderation queue. Defaults to what needs a decision. */
export async function GET(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "PENDING_REVIEW";
  const track = searchParams.get("track");

  const demands = await prisma.buyerDemand.findMany({
    where: {
      ...(status !== "ALL" ? { status: status as "PENDING_REVIEW" } : {}),
      ...(track === "international_b2b" || track === "local_ecommerce" ? { track } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 500,
    include: {
      user: { select: { id: true, name: true, email: true } },
      company: { select: { id: true, displayName: true } },
      _count: { select: { contactRequests: true } },
    },
  });

  const counts = await prisma.buyerDemand.groupBy({ by: ["status"], _count: true });

  return NextResponse.json({
    demands,
    counts: Object.fromEntries(counts.map((c) => [c.status, c._count])),
  });
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = adminDemandActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const { id, action, moderationNote, maxResponders } = parsed.data;

  const demand = await prisma.buyerDemand.findUnique({
    where: { id },
    include: { user: { select: { email: true, name: true } } },
  });
  if (!demand) {
    return NextResponse.json({ error: "Demand not found." }, { status: 404 });
  }

  const status = action === "APPROVE" ? "APPROVED" : action === "REJECT" ? "REJECTED" : "CLOSED";

  const updated = await prisma.buyerDemand.update({
    where: { id },
    data: {
      status,
      moderationNote: moderationNote ?? demand.moderationNote,
      ...(maxResponders ? { maxResponders } : {}),
      reviewedById: session.user.id,
      reviewedAt: new Date(),
    },
  });
  revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");

  if (demand.user?.email && (action === "APPROVE" || action === "REJECT")) {
    const approved = action === "APPROVE";
    sendTransactionalEmail({
      kind: approved ? "demand.approved" : "demand.rejected",
      to: demand.user.email,
      subject: approved
        ? `Your demand "${demand.title}" is live`
        : `Your demand "${demand.title}" needs changes`,
      html: approved
        ? `<h2>Your demand is live</h2>
           <p>Hello ${demand.user.name || "there"}, suppliers can now see <strong>${demand.title}</strong> and ask to be connected.</p>
           <p>Your contact details stay hidden until you accept a supplier.</p>`
        : `<h2>We couldn't publish this demand</h2>
           <p>Hello ${demand.user.name || "there"}, your demand <strong>${demand.title}</strong> wasn't published.</p>
           ${moderationNote ? `<p><strong>Reason:</strong> ${moderationNote}</p>` : ""}
           <p>You're welcome to edit and post it again.</p>`,
    });
  }

  return NextResponse.json({ demand: updated });
}
