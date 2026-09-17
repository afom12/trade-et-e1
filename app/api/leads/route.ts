import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { sendTransactionalEmail } from "@/lib/email/send";
import { notifyCompanyMembers } from "@/lib/notifications";
import {
  buyerLeadConfirmationEmail,
  escapeEmailHtml,
  safeEmailSubject,
  sellerNewLeadEmail,
} from "@/lib/email/templates";
import { leadCaptureSchema } from "@/lib/validation/lead";
import { resolveTargetCompanyId } from "@/lib/lead-routing";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";

export async function POST(request: Request) {
  try {
    const authResult = await requireAuthApi();
    if ("error" in authResult) {
      return NextResponse.json(
        { error: "Please sign up or sign in before sending an inquiry.", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }
    const { session } = authResult;

    const body = await request.json().catch(() => null);
    const parsed = leadCaptureSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid payload";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const rateLimit = await consumeApiRateLimit({
      namespace: "lead-create",
      identity: getRequestIdentity(request, session.user.id),
      limit: 20,
      windowMs: 10 * 60 * 1000,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests were submitted. Please wait before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    // Route from the listing rather than trusting the form to send the right
    // company. Several buyer entry points never sent `targetCompanyId`, which
    // produced leads no supplier could ever see. The listing's owner is the
    // authoritative answer, so it wins over whatever the client supplied.
    const derivedTargetCompanyId = await resolveTargetCompanyId({
      b2bProductId: parsed.data.b2bProductId,
      localProductId: parsed.data.localProductId,
    });
    const targetCompanyId = derivedTargetCompanyId ?? parsed.data.targetCompanyId ?? null;

    const reusableLead = parsed.data.source === "PRODUCT_INQUIRY"
      ? await prisma.lead.findFirst({
          where: {
            userId: session.user.id,
            targetCompanyId,
            b2bProductId: parsed.data.b2bProductId ?? null,
            localProductId: parsed.data.localProductId ?? null,
            status: { in: ["NEW", "CONTACTED", "IN_PROGRESS"] },
          },
          orderBy: { createdAt: "desc" },
          select: { id: true },
        })
      : null;

    const leadData = {
        // Account identity is authoritative. Form values cannot impersonate
        // another buyer after authentication.
        name: session.user.name,
        phone: parsed.data.phone,
        email: session.user.email,
        itemRequested: parsed.data.itemRequested,
        requestedAmount: parsed.data.requestedAmount,
        budget: parsed.data.budget,
        track: parsed.data.track,
        notes: parsed.data.notes,
        source: parsed.data.source,
        userId: session.user.id,
        requesterCompanyId: parsed.data.requesterCompanyId,
        targetCompanyId,
        b2bProductId: parsed.data.b2bProductId,
        localProductId: parsed.data.localProductId,
    };
    const lead = reusableLead
      ? await prisma.lead.update({
          where: { id: reusableLead.id },
          data: {
            requestedAmount: parsed.data.requestedAmount,
            budget: parsed.data.budget,
            notes: parsed.data.notes,
          },
          select: {
            id: true, name: true, phone: true, email: true, itemRequested: true,
            requestedAmount: true, status: true, source: true, createdAt: true,
          },
        })
      : await prisma.lead.create({
      data: leadData,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        itemRequested: true,
        requestedAmount: true,
        status: true,
        source: true,
        createdAt: true,
      },
    });

    if (reusableLead) {
      await prisma.conversationParticipantState.updateMany({
        where: { leadId: lead.id, hiddenAt: { not: null } },
        data: { hiddenAt: null },
      });
    }

    // Meter the seller's package lead allowance (ServicePackage.maxRequests
    // for SELLER packages — see schema comment). This was previously set on
    // activation but never decremented, so it never reflected real usage.
    // Best-effort and non-blocking: the lead already exists and must still
    // reach the inbox, so a metering failure must never fail the submission.
    // Guarded by requestsRemaining > 0 so it floors at 0 instead of going
    // negative; the actual inbox cutoff is the leadAccess gate in
    // app/api/company/leads/route.ts, not this counter reaching zero.
    if (targetCompanyId && !reusableLead) {
      const productTrack = parsed.data.b2bProductId
        ? "INTERNATIONAL_B2B"
        : parsed.data.localProductId
          ? "LOCAL_B2B"
          : null;

      if (productTrack) {
        prisma.userSubscription
          .updateMany({
            where: {
              companyId: targetCompanyId,
              status: "ACTIVE",
              endDate: { gte: new Date() },
              requestsRemaining: { gt: 0 },
              package: { track: productTrack, audience: "SELLER" },
            },
            data: { requestsRemaining: { decrement: 1 } },
          })
          .catch((error) => console.error("Failed to meter seller lead allowance:", error));
      }
    }

    // Notify the TradeEthiopia sourcing desk (unchanged behaviour, now non-blocking).
    sendTransactionalEmail({
      kind: "lead.admin-desk",
      to: process.env.GMAIL || "sales@tradethiopia.com",
      subject: safeEmailSubject(
        `[TradeEthiopia Lead / RFQ] ${parsed.data.itemRequested} from ${session.user.name}`
      ),
      html: `
        <h2>New Sourcing Lead / RFQ Submitted</h2>
        <p><strong>Customer Name:</strong> ${escapeEmailHtml(session.user.name)}</p>
        <p><strong>Mandatory Phone Number:</strong> ${escapeEmailHtml(parsed.data.phone)}</p>
        <p><strong>Email Address:</strong> ${escapeEmailHtml(session.user.email)}</p>
        <p><strong>Item / Service Requested:</strong> ${escapeEmailHtml(parsed.data.itemRequested)}</p>
        <p><strong>Desired Quantity / Amount:</strong> ${escapeEmailHtml(parsed.data.requestedAmount)}</p>
        <p><strong>Budget / Destination:</strong> ${escapeEmailHtml(parsed.data.budget || "N/A")}</p>
        <p><strong>Additional Notes:</strong> ${escapeEmailHtml(parsed.data.notes || "None")}</p>
        <p><strong>Lead Source:</strong> ${escapeEmailHtml(parsed.data.source)}</p>
        <p><strong>Submitted At:</strong> ${lead.createdAt.toISOString()}</p>
      `,
    });

    // Notify the supplier this inquiry was aimed at, so they don't have to be
    // logged in to discover they have business waiting.
    let targetCompanyName: string | null = null;
    if (targetCompanyId) {
      const targetCompany = await prisma.company.findUnique({
        where: { id: targetCompanyId },
        select: { displayName: true, email: true },
      });

      if (targetCompany) {
        targetCompanyName = targetCompany.displayName;

        const dashboardPath = "/mydashboard/seller/leads-inbox";

        if (targetCompany.email) {
          const { subject, html } = sellerNewLeadEmail({
            companyName: targetCompany.displayName,
            dashboardPath,
            buyerName: session.user.name,
            buyerPhone: parsed.data.phone,
            buyerEmail: session.user.email,
            itemRequested: parsed.data.itemRequested,
            requestedAmount: parsed.data.requestedAmount,
            budget: parsed.data.budget,
            notes: parsed.data.notes,
          });

          sendTransactionalEmail({ kind: "lead.seller-notify", to: targetCompany.email, subject, html });
        } else {
          console.warn(
            `[email:lead.seller-notify] company ${targetCompanyId} has no email on file — supplier not notified for lead ${lead.id}`
          );
        }

        // In-app notification for every active team member, independent of
        // whether the company has an email on file — unlike the email above,
        // this reaches the whole team, not just the single notify address.
        notifyCompanyMembers(targetCompanyId, {
          type: "LEAD_NEW",
          title: `New inquiry: ${parsed.data.itemRequested}`,
          body: `${session.user.name} requested ${parsed.data.requestedAmount}`,
          link: `${dashboardPath}?companyId=${targetCompanyId}`,
        });
      }
    }

    // Confirm receipt to the buyer so the platform doesn't feel silent.
    const { subject, html } = buyerLeadConfirmationEmail({
      targetCompanyName,
      buyerName: session.user.name,
      buyerPhone: parsed.data.phone,
      buyerEmail: session.user.email,
      itemRequested: parsed.data.itemRequested,
      requestedAmount: parsed.data.requestedAmount,
      budget: parsed.data.budget,
      notes: parsed.data.notes,
    });

    sendTransactionalEmail({ kind: "lead.buyer-confirm", to: session.user.email, subject, html });

    return NextResponse.json(
      {
        success: true,
        message: "Thank you! Your request has been received. Our team will contact you shortly.",
        lead,
        reusedConversation: Boolean(reusableLead),
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Lead submission error:", error);
    return NextResponse.json(
      { error: "Failed to process your request. Please try again or contact support." },
      { status: 500 }
    );
  }
}
