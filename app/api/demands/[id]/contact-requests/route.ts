import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { canCompanyContactDemand, publicDemandWhere } from "@/lib/demand-access";
import { demandContactRequestSchema, demandContactResponseSchema } from "@/lib/validation/demand";
import { sendTransactionalEmail } from "@/lib/email/send";
import { escapeEmailHtml, safeEmailSubject } from "@/lib/email/templates";
import { getBuyerTrackRfqAccess } from "@/lib/buyer-access";
import { createNotification } from "@/lib/notifications";
import { revalidateTag } from "next/cache";
import { B2B_MARKETPLACE_CACHE_TAGS } from "@/lib/b2b-marketplace-data";

const FAILURE_STATUS: Record<string, number> = {
  OWN_DEMAND: 400,
  NO_COMPANY: 403,
  TRACK_MISMATCH: 403,
  NO_LEAD_ACCESS: 403,
};

/**
 * A supplier asks to be connected to the buyer behind a demand.
 *
 * The responder cap is enforced inside a serializable transaction: the row goes
 * in first, then the count is re-checked, so two suppliers racing for the last
 * slot cannot both get in. Same approach as lib/supplier-access.ts.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;
  const { id } = await params;

  const body = await request.json().catch(() => null);
  const parsed = demandContactRequestSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  const demand = await prisma.buyerDemand.findFirst({
    where: { id, ...publicDemandWhere() },
    select: { id: true, userId: true, track: true, title: true, maxResponders: true },
  });
  if (!demand) {
    return NextResponse.json({ error: "This demand is no longer open." }, { status: 404 });
  }

  const eligibility = await canCompanyContactDemand({ userId: session.user.id, demand });
  if (!eligibility.ok) {
    return NextResponse.json(
      { error: eligibility.message, code: eligibility.code },
      { status: FAILURE_STATUS[eligibility.code] ?? 403 }
    );
  }

  const existing = await prisma.demandContactRequest.findUnique({
    where: { demandId_companyId: { demandId: id, companyId: eligibility.companyId } },
    select: { id: true, status: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "You've already asked to be connected to this buyer.", code: "ALREADY_REQUESTED", request: existing },
      { status: 409 }
    );
  }

  try {
    const created = await prisma.$transaction(
      async (tx) => {
        const row = await tx.demandContactRequest.create({
          data: {
            demandId: id,
            companyId: eligibility.companyId,
            userId: session.user.id,
            message: parsed.data.message ?? null,
          },
        });

        const total = await tx.demandContactRequest.count({ where: { demandId: id } });
        if (total > demand.maxResponders) {
          throw new ResponderCapError();
        }
        return row;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    const buyer = await prisma.user.findUnique({
      where: { id: demand.userId },
      select: { email: true, name: true },
    });
    if (buyer?.email) {
      sendTransactionalEmail({
        kind: "demand.contact-request",
        to: buyer.email,
        subject: safeEmailSubject(`A supplier wants to quote on "${demand.title}"`),
        html: `
          <h2>${escapeEmailHtml(eligibility.companyName)} would like to connect</h2>
          <p>Hello ${escapeEmailHtml(buyer.name || "there")},</p>
          <p>A verified supplier has responded to your demand <strong>${escapeEmailHtml(demand.title)}</strong>.</p>
          ${parsed.data.message ? `<p><em>"${escapeEmailHtml(parsed.data.message)}"</em></p>` : ""}
          <p>Open your dashboard to accept or decline. Your contact details stay hidden until you accept.</p>
        `,
      });
    }

    createNotification({
      userId: demand.userId,
      type: "DEMAND_CONTACT_REQUEST",
      title: `${eligibility.companyName} wants to connect`,
      body: `Responded to your demand "${demand.title}"`,
      link: "/mydashboard/buyer",
    });

    revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (error) {
    if (error instanceof ResponderCapError) {
      return NextResponse.json(
        { error: "This buyer has already received the maximum number of supplier responses.", code: "RESPONDER_CAP_REACHED" },
        { status: 409 }
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json(
          { error: "You've already asked to be connected to this buyer.", code: "ALREADY_REQUESTED" },
          { status: 409 }
        );
      }
      if (error.code === "P2034") {
        return NextResponse.json(
          { error: "Another supplier responded at the same moment. Please try again.", code: "CONFLICT" },
          { status: 409 }
        );
      }
    }
    throw error;
  }
}

/** The buyer accepts or declines one supplier's request. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;
  const { id } = await params;

  const body = await request.json().catch(() => null);
  const parsed = demandContactResponseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  const demand = await prisma.buyerDemand.findUnique({
    where: { id },
    select: { userId: true, title: true, track: true, contactName: true, contactPhone: true, contactEmail: true },
  });
  if (!demand || demand.userId !== session.user.id) {
    return NextResponse.json({ error: "Demand not found." }, { status: 404 });
  }

  const buyerAccess = await getBuyerTrackRfqAccess(session.user.id, demand.track);
  if (!buyerAccess.hasActivePackage) {
    return NextResponse.json(
      {
        error: "Choose a buyer package that includes Post buying requests to manage supplier responses.",
        code: "BUYER_POST_REQUESTS_REQUIRED",
      },
      { status: 403 }
    );
  }

  const contactRequest = await prisma.demandContactRequest.findFirst({
    where: { id: parsed.data.requestId, demandId: id },
    include: { user: { select: { email: true } }, company: { select: { displayName: true } } },
  });
  if (!contactRequest) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }
  if (contactRequest.status !== "PENDING") {
    return NextResponse.json({ error: "You've already responded to this supplier." }, { status: 409 });
  }

  const accepted = parsed.data.action === "ACCEPT";
  const updated = await prisma.demandContactRequest.update({
    where: { id: contactRequest.id },
    data: { status: accepted ? "ACCEPTED" : "DECLINED", respondedAt: new Date() },
  });

  // Acceptance is the moment the buyer's details are released, so it is also
  // the only moment we push them anywhere.
  if (accepted && contactRequest.user?.email) {
    sendTransactionalEmail({
      kind: "demand.contact-accepted",
      to: contactRequest.user.email,
      subject: safeEmailSubject(`Buyer accepted your request on "${demand.title}"`),
      html: `
        <h2>You're connected</h2>
        <p>The buyer behind <strong>${escapeEmailHtml(demand.title)}</strong> accepted your request.</p>
        <p><strong>Contact:</strong> ${escapeEmailHtml(demand.contactName)}<br/>
           <strong>Phone:</strong> ${escapeEmailHtml(demand.contactPhone)}
           ${demand.contactEmail ? `<br/><strong>Email:</strong> ${escapeEmailHtml(demand.contactEmail)}` : ""}</p>
      `,
    });
  }

  // In-app notification covers both outcomes, unlike the email above which
  // only covers acceptance — a decline is worth knowing about too.
  createNotification({
    userId: contactRequest.userId,
    type: "DEMAND_CONTACT_RESPONSE",
    title: accepted ? `Buyer accepted your request` : `Buyer declined your request`,
    body: `"${demand.title}"`,
    link: "/marketplace/b2b",
  });

  return NextResponse.json({ request: updated });
}

class ResponderCapError extends Error {
  constructor() {
    super("Responder cap reached.");
    this.name = "ResponderCapError";
  }
}
