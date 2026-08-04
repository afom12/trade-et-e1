import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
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
import {
  BUYER_RFQ_WINDOW_DAYS,
  METERED_RFQ_SOURCES,
  UNLIMITED_THRESHOLD,
  canBuyerMessageSuppliers,
  getBuyerTrackRfqAccess,
} from "@/lib/buyer-access";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { getCompanyAccessLevel, mapBusinessTrackToPackageTrack } from "@/lib/company-access";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = leadCaptureSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid payload";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    const rateLimit = await consumeApiRateLimit({
      namespace: "lead-create",
      identity: getRequestIdentity(request, session?.user?.id),
      limit: session?.user?.id ? 20 : 5,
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

    // RFQ volume is metered per buyer package (lib/buyer-access.ts). Anonymous
    // submissions stay uncapped — there is no account to meter them against,
    // and gating them would close the top of the funnel.
    if (METERED_RFQ_SOURCES.includes(parsed.data.source)) {
      if (!session?.user?.id) {
        return NextResponse.json(
          {
            error: "Sign in with an active buyer package for this marketplace to submit a sourcing request.",
            code: "AUTH_REQUIRED",
          },
          { status: 401 }
        );
      }
      const trackAccess = await getBuyerTrackRfqAccess(
        session.user.id,
        parsed.data.track
      );
      if (!trackAccess.hasActivePackage) {
        return NextResponse.json(
          {
            error: "Choose a buyer package that includes Post buying requests for this marketplace.",
            code: "BUYER_POST_REQUESTS_REQUIRED",
          },
          { status: 403 }
        );
      }
      const { maxRfqs, rfqsUsed } = trackAccess;
      if (maxRfqs < UNLIMITED_THRESHOLD && rfqsUsed >= maxRfqs) {
        return NextResponse.json(
          {
            error: `You've used all ${maxRfqs} sourcing requests available in the last ${BUYER_RFQ_WINDOW_DAYS} days. Upgrade your sourcing package for a higher allowance.`,
            code: "RFQ_LIMIT_REACHED",
          },
          { status: 429 }
        );
      }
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

    if (targetCompanyId) {
      const targetCompany = await prisma.company.findUnique({
        where: { id: targetCompanyId },
        select: { businessTrack: true },
      });
      const sellerTrack = targetCompany
        ? mapBusinessTrackToPackageTrack(targetCompany.businessTrack)
        : null;
      const sellerAccess = sellerTrack
        ? await getCompanyAccessLevel(targetCompanyId, sellerTrack)
        : null;
      if (!sellerAccess?.canReceiveInquiries) {
        return NextResponse.json(
          {
            error: "This supplier is not currently accepting marketplace inquiries.",
            code: "SUPPLIER_INQUIRIES_UNAVAILABLE",
          },
          { status: 403 }
        );
      }
      if (!session?.user?.id) {
        return NextResponse.json(
          {
            error: "Sign in with a buyer sourcing package to message this supplier.",
            code: "AUTH_REQUIRED",
          },
          { status: 401 }
        );
      }
      const canMessage = await canBuyerMessageSuppliers(
        session.user.id,
        parsed.data.track
      );
      if (!canMessage) {
        return NextResponse.json(
          {
            error: "Your buyer sourcing package does not include supplier messaging.",
            code: "BUYER_MESSAGE_ACCESS_REQUIRED",
          },
          { status: 403 }
        );
      }
    }

    const lead = await prisma.lead.create({
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email,
        itemRequested: parsed.data.itemRequested,
        requestedAmount: parsed.data.requestedAmount,
        budget: parsed.data.budget,
        track: parsed.data.track,
        notes: parsed.data.notes,
        source: parsed.data.source,
        userId: session?.user?.id || null,
        requesterCompanyId: parsed.data.requesterCompanyId,
        targetCompanyId,
        b2bProductId: parsed.data.b2bProductId,
        localProductId: parsed.data.localProductId,
      },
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

    // Meter the seller's package lead allowance (ServicePackage.maxRequests
    // for SELLER packages — see schema comment). This was previously set on
    // activation but never decremented, so it never reflected real usage.
    // Best-effort and non-blocking: the lead already exists and must still
    // reach the inbox, so a metering failure must never fail the submission.
    // Guarded by requestsRemaining > 0 so it floors at 0 instead of going
    // negative; the actual inbox cutoff is the leadAccess gate in
    // app/api/company/leads/route.ts, not this counter reaching zero.
    if (targetCompanyId) {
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
        `[TradeEthiopia Lead / RFQ] ${parsed.data.itemRequested} from ${parsed.data.name}`
      ),
      html: `
        <h2>New Sourcing Lead / RFQ Submitted</h2>
        <p><strong>Customer Name:</strong> ${escapeEmailHtml(parsed.data.name)}</p>
        <p><strong>Mandatory Phone Number:</strong> ${escapeEmailHtml(parsed.data.phone)}</p>
        <p><strong>Email Address:</strong> ${escapeEmailHtml(parsed.data.email || "N/A")}</p>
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
        select: { displayName: true, email: true, businessTrack: true },
      });

      if (targetCompany) {
        targetCompanyName = targetCompany.displayName;

        const dashboardPath =
          targetCompany.businessTrack === "local_ecommerce"
            ? "/mydashboard/local/leads-inbox"
            : "/mydashboard/international-b2b/leads-inbox";

        if (targetCompany.email) {
          const { subject, html } = sellerNewLeadEmail({
            companyName: targetCompany.displayName,
            dashboardPath,
            buyerName: parsed.data.name,
            buyerPhone: parsed.data.phone,
            buyerEmail: parsed.data.email,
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
          body: `${parsed.data.name} requested ${parsed.data.requestedAmount}`,
          link: `${dashboardPath}?companyId=${targetCompanyId}`,
        });
      }
    }

    // Confirm receipt to the buyer so the platform doesn't feel silent.
    if (parsed.data.email) {
      const { subject, html } = buyerLeadConfirmationEmail({
        targetCompanyName,
        buyerName: parsed.data.name,
        buyerPhone: parsed.data.phone,
        buyerEmail: parsed.data.email,
        itemRequested: parsed.data.itemRequested,
        requestedAmount: parsed.data.requestedAmount,
        budget: parsed.data.budget,
        notes: parsed.data.notes,
      });

      sendTransactionalEmail({ kind: "lead.buyer-confirm", to: parsed.data.email, subject, html });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Thank you! Your request has been received. Our team will contact you shortly.",
        lead,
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
