import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { updateLeadStatusSchema } from "@/lib/validation/lead";

export async function GET(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    const isDev = process.env.NODE_ENV === "development";

    if (!session?.user?.id && !isDev) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userRole = (session?.user as { role?: string })?.role?.toLowerCase();
    if (userRole !== "admin" && !isDev) {
      return NextResponse.json({ error: "Forbidden. Admin privileges required." }, { status: 403 });
    }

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

    const leads = await prisma.lead.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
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
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden. Admin privileges required." }, { status: 403 });
    }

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
        status: parsed.data.status,
        ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
      },
    });

    return NextResponse.json({ lead: updatedLead }, { status: 200 });
  } catch (error: unknown) {
    console.error("Update lead status error:", error);
    return NextResponse.json({ error: "Failed to update lead status." }, { status: 500 });
  }
}
