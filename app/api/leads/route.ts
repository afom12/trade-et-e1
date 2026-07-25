import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/sendEmail";
import { leadCaptureSchema } from "@/lib/validation/lead";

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
        targetCompanyId: parsed.data.targetCompanyId,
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

    // Try sending email notification to TradeEthiopia Sourcing Desk
    try {
      const recipientEmail = process.env.GMAIL || "sales@tradethiopia.com";
      const subject = `[TradeEthiopia Lead / RFQ] ${parsed.data.itemRequested} from ${parsed.data.name}`;
      const emailBody = `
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
      `;

      if (process.env.GMAIL && process.env.GENPASSWORD) {
        await sendEmail({
          to: recipientEmail,
          from: process.env.GMAIL,
          subject,
          message: emailBody,
        });
      }
    } catch (emailErr) {
      console.warn("Could not dispatch lead email notification:", emailErr);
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
