import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { sendEmail } from "@/lib/sendEmail";
import { replyLeadSchema, updateLeadStatusSchema } from "@/lib/validation/lead";

export async function GET(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const trackParam = searchParams.get("track");

    const whereClause: Record<string, unknown> = {};

    if (statusParam && statusParam !== "ALL") {
      whereClause.status = statusParam;
    }

    if (trackParam && trackParam !== "ALL") {
      whereClause.track = trackParam;
    }

    // "routing=desk": inquiries with no supplier company, handled by the
    // TradeEthiopia trade desk (most Africa Trade catalogue inquiries).
    if (searchParams.get("routing") === "desk") {
      whereClause.targetCompanyId = null;
    }

    const leads = await prisma.lead.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        requesterCompany: { select: { id: true, displayName: true } },
        targetCompany: { select: { id: true, displayName: true } },
        b2bProduct: { select: { id: true, productName: true } },
        localProduct: { select: { id: true, title: true } },
        africaProduct: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json({ leads }, { status: 200 });
  } catch (error: unknown) {
    console.error("Fetch admin leads failed:", error);
    return NextResponse.json({ error: "Failed to fetch leads." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const leadId = body?.id;

    if (!leadId || typeof leadId !== "string") {
      return NextResponse.json({ error: "Lead ID is required." }, { status: 400 });
    }

    const parsed = updateLeadStatusSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message || "Invalid status payload";
      return NextResponse.json({ error: issue }, { status: 400 });
    }

    const updatedLead = await prisma.lead.update({
      where: { id: leadId },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
        ...(parsed.data.pinned !== undefined ? { pinned: parsed.data.pinned } : {}),
      },
    });

    return NextResponse.json({ lead: updatedLead }, { status: 200 });
  } catch (error: unknown) {
    console.error("Update lead status error:", error);
    return NextResponse.json({ error: "Failed to update lead status." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const leadId = body?.id;

    if (!leadId || typeof leadId !== "string") {
      return NextResponse.json({ error: "Lead ID is required." }, { status: 400 });
    }

    await prisma.lead.update({ where: { id: leadId }, data: { status: "CLOSED" } });

    return NextResponse.json({ success: true, archived: true }, { status: 200 });
  } catch (error: unknown) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    console.error("Archive lead error:", error);
    return NextResponse.json({ error: "Failed to archive lead." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const leadId = body?.id;

    if (!leadId || typeof leadId !== "string") {
      return NextResponse.json({ error: "Lead ID is required." }, { status: 400 });
    }

    const parsed = replyLeadSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message || "Invalid message payload";
      return NextResponse.json({ error: issue }, { status: 400 });
    }

    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    if (!lead.email) {
      return NextResponse.json({ error: "This lead has no email address on file." }, { status: 400 });
    }

    if (!process.env.GMAIL || !process.env.GENPASSWORD) {
      return NextResponse.json({ error: "Email is not configured." }, { status: 500 });
    }

    const subject = `Re: your inquiry — ${lead.itemRequested} | TradeEthiopia`;
    const emailBody = `
      <p>Hi ${lead.name},</p>
      <p>${parsed.data.message.replace(/\n/g, "<br />")}</p>
      <p>— TradeEthiopia Sourcing Desk</p>
    `;

    await sendEmail({
      to: lead.email,
      from: process.env.GMAIL,
      subject,
      message: emailBody,
    });

    const updatedLead = await prisma.lead.update({
      where: { id: leadId },
      data: {
        notes: `${lead.notes ? `${lead.notes}\n\n` : ""}[Admin reply ${new Date().toISOString()}]: ${parsed.data.message}`,
      },
    });

    return NextResponse.json({ lead: updatedLead }, { status: 200 });
  } catch (error: unknown) {
    console.error("Reply to lead error:", error);
    return NextResponse.json({ error: "Failed to send reply." }, { status: 500 });
  }
}
