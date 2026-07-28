import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/send";
import { buyerLeadConfirmationEmail, sellerNewLeadEmail } from "@/lib/email/templates";
import { leadCaptureSchema } from "@/lib/validation/lead";
import { resolveTargetCompanyId } from "@/lib/lead-routing";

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

    // Route from the listing rather than trusting the form to send the right
    // company. Several buyer entry points never sent `targetCompanyId`, which
    // produced leads no supplier could ever see. The listing's owner is the
    // authoritative answer, so it wins over whatever the client supplied.
    const derivedTargetCompanyId = await resolveTargetCompanyId({
      b2bProductId: parsed.data.b2bProductId,
      localProductId: parsed.data.localProductId,
    });
    const targetCompanyId = derivedTargetCompanyId ?? parsed.data.targetCompanyId ?? null;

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

    // Notify the TradeEthiopia sourcing desk (unchanged behaviour, now non-blocking).
    sendTransactionalEmail({
      kind: "lead.admin-desk",
      to: process.env.GMAIL || "sales@tradethiopia.com",
      subject: `[TradeEthiopia Lead / RFQ] ${parsed.data.itemRequested} from ${parsed.data.name}`,
      html: `
        <h2>New Sourcing Lead / RFQ Submitted</h2>
        <p><strong>Customer Name:</strong> ${parsed.data.name}</p>
        <p><strong>Mandatory Phone Number:</strong> <a href="tel:${parsed.data.phone}">${parsed.data.phone}</a></p>
        <p><strong>Email Address:</strong> ${parsed.data.email || "N/A"}</p>
        <p><strong>Item / Service Requested:</strong> ${parsed.data.itemRequested}</p>
        <p><strong>Desired Quantity / Amount:</strong> ${parsed.data.requestedAmount}</p>
        <p><strong>Budget / Destination:</strong> ${parsed.data.budget || "N/A"}</p>
        <p><strong>Additional Notes:</strong> ${parsed.data.notes || "None"}</p>
        <p><strong>Lead Source:</strong> ${parsed.data.source}</p>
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

        if (targetCompany.email) {
          const dashboardPath =
            targetCompany.businessTrack === "local_ecommerce"
              ? "/mydashboard/local/leads-inbox"
              : "/mydashboard/international-b2b/leads-inbox";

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
