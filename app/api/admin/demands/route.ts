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
      contactRequests: {
        orderBy: { createdAt: "desc" },
        include: {
          company: {
            select: {
              id: true,
              displayName: true,
              legalName: true,
              phone: true,
              email: true,
              city: true,
              businessTrack: true,
              logoUrl: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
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
  if (!body || (!body.id && !body.ids)) {
    return NextResponse.json({ error: "Demand ID or IDs are required." }, { status: 400 });
  }

  // Handle Bulk Action (e.g. { ids: string[], action: string, moderationNote?: string })
  if (Array.isArray(body.ids) && body.ids.length > 0) {
    if (!body.action) {
      return NextResponse.json({ error: "Action is required for bulk update." }, { status: 400 });
    }

    const status =
      body.action === "APPROVE"
        ? "APPROVED"
        : body.action === "REJECT"
        ? "REJECTED"
        : body.action === "CLOSE"
        ? "CLOSED"
        : body.action === "PENDING_REVIEW"
        ? "PENDING_REVIEW"
        : undefined;

    if (!status) {
      return NextResponse.json({ error: "Invalid bulk action." }, { status: 400 });
    }

    if (body.action === "APPROVE") {
      // If any of the approved demands are expired or have past date, renew their validity window for 30 days
      await prisma.buyerDemand.updateMany({
        where: {
          id: { in: body.ids },
          expiresAt: { lte: new Date() },
        },
        data: {
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
    }

    const result = await prisma.buyerDemand.updateMany({
      where: { id: { in: body.ids } },
      data: {
        status,
        ...(body.moderationNote !== undefined ? { moderationNote: body.moderationNote } : {}),
        reviewedById: session.user.id,
        reviewedAt: new Date(),
      },
    });

    revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");

    return NextResponse.json({
      success: true,
      count: result.count,
      status,
    });
  }

  const demand = await prisma.buyerDemand.findUnique({
    where: { id: body.id },
    include: { user: { select: { email: true, name: true } } },
  });
  if (!demand) {
    return NextResponse.json({ error: "Demand not found." }, { status: 404 });
  }

  // Handle Full Edit or Single Action Mode
  let updatedData: any = {};

  if (body.action) {
    const status =
      body.action === "APPROVE"
        ? "APPROVED"
        : body.action === "REJECT"
        ? "REJECTED"
        : body.action === "CLOSE"
        ? "CLOSED"
        : body.action === "PENDING_REVIEW"
        ? "PENDING_REVIEW"
        : demand.status;

    const isExpired = !demand.expiresAt || new Date(demand.expiresAt) <= new Date();

    updatedData = {
      status,
      ...(body.action === "APPROVE" && isExpired
        ? { expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
        : {}),
      moderationNote: body.moderationNote !== undefined ? body.moderationNote : demand.moderationNote,
      ...(body.maxResponders ? { maxResponders: Number(body.maxResponders) } : {}),
      reviewedById: session.user.id,
      reviewedAt: new Date(),
    };
  } else {
    // Edit details
    updatedData = {
      ...(body.title ? { title: body.title.trim() } : {}),
      ...(body.description !== undefined ? { description: body.description.trim() } : {}),
      ...(body.category !== undefined ? { category: body.category?.trim() || null } : {}),
      ...(body.quantity ? { quantity: body.quantity.trim() } : {}),
      ...(body.budget !== undefined ? { budget: body.budget?.trim() || null } : {}),
      ...(body.destination !== undefined ? { destination: body.destination?.trim() || null } : {}),
      ...(body.contactName ? { contactName: body.contactName.trim() } : {}),
      ...(body.contactPhone ? { contactPhone: body.contactPhone.trim() } : {}),
      ...(body.contactEmail !== undefined ? { contactEmail: body.contactEmail?.trim() || null } : {}),
      ...(body.status ? { status: body.status } : {}),
      ...(body.maxResponders ? { maxResponders: Number(body.maxResponders) } : {}),
      ...(body.track ? { track: body.track } : {}),
      ...(body.expiresAt ? { expiresAt: new Date(body.expiresAt) } : {}),
    };
  }

  const updated = await prisma.buyerDemand.update({
    where: { id: body.id },
    data: updatedData,
    include: {
      user: { select: { id: true, name: true, email: true } },
      company: { select: { id: true, displayName: true } },
      _count: { select: { contactRequests: true } },
      contactRequests: {
        orderBy: { createdAt: "desc" },
        include: {
          company: {
            select: {
              id: true,
              displayName: true,
              legalName: true,
              phone: true,
              email: true,
              city: true,
              businessTrack: true,
              logoUrl: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
    },
  });

  revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");

  if (demand.user?.email && (body.action === "APPROVE" || body.action === "REJECT")) {
    const approved = body.action === "APPROVE";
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
           ${body.moderationNote ? `<p><strong>Reason:</strong> ${body.moderationNote}</p>` : ""}
           <p>You're welcome to edit and post it again.</p>`,
    });
  }

  return NextResponse.json({ demand: updated });
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  if (!body || !body.title || !body.quantity || !body.contactName || !body.contactPhone) {
    return NextResponse.json(
      { error: "Title, quantity, contact name, and phone number are required." },
      { status: 400 }
    );
  }

  const durationDays = Number(body.durationDays) || 30;
  const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);
  const isApproved = body.publishDirectly !== false;

  const newDemand = await prisma.buyerDemand.create({
    data: {
      userId: session.user.id,
      companyId: body.companyId || null,
      title: body.title.trim(),
      description: body.description?.trim() || body.title.trim(),
      category: body.category?.trim() || null,
      quantity: body.quantity.trim(),
      budget: body.budget?.trim() || null,
      destination: body.destination?.trim() || null,
      track: body.track === "local_ecommerce" ? "local_ecommerce" : "international_b2b",
      contactName: body.contactName.trim(),
      contactPhone: body.contactPhone.trim(),
      contactEmail: body.contactEmail?.trim() || null,
      status: isApproved ? "APPROVED" : "PENDING_REVIEW",
      reviewedById: isApproved ? session.user.id : null,
      reviewedAt: isApproved ? new Date() : null,
      expiresAt,
      maxResponders: Number(body.maxResponders) || 10,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      company: { select: { id: true, displayName: true } },
      _count: { select: { contactRequests: true } },
    },
  });

  revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");

  return NextResponse.json({ demand: newDemand }, { status: 201 });
}

export async function DELETE(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const idsParam = searchParams.get("ids");
  const ids = idsParam ? idsParam.split(",").map((s) => s.trim()).filter(Boolean) : id ? [id] : [];

  if (ids.length === 0) {
    return NextResponse.json({ error: "Demand ID or IDs are required." }, { status: 400 });
  }

  const result = await prisma.buyerDemand.deleteMany({
    where: { id: { in: ids } },
  });

  revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");

  return NextResponse.json({ success: true, count: result.count });
}
