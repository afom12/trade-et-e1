import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  sendTransactionalEmailAndWait,
} from "@/lib/email/send";
import {
  consultancyAdminNotificationEmail,
  consultancyApplicantConfirmationEmail,
} from "@/lib/email/templates";
import { consultancyApplicationSchema } from "@/lib/validation/consultancy";
import { consumeApiRateLimit } from "@/lib/api-rate-limit";

/**
 * POST /api/consultancy — Public consultancy intake form submission.
 *
 * No auth required: this is a marketing funnel for cold visitors, diaspora
 * investors, and international organisations. Rate-limited by IP to prevent
 * abuse.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = consultancyApplicationSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid payload";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    // Rate-limit by IP — 5 submissions per 10 minutes for anonymous visitors.
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const rateLimit = await consumeApiRateLimit({
      namespace: "consultancy-apply",
      identity: ip,
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    // Optional file attachment handling
    let emailAttachments: Array<{ filename: string; content: Buffer; contentType?: string }> | undefined;
    if (parsed.data.attachmentData && parsed.data.attachmentName) {
      try {
        const base64Clean = parsed.data.attachmentData.replace(/^data:[^;]+;base64,/, "");
        const fileBuffer = Buffer.from(base64Clean, "base64");
        emailAttachments = [
          {
            filename: parsed.data.attachmentName,
            content: fileBuffer,
            contentType: parsed.data.attachmentType || undefined,
          },
        ];
      } catch (e) {
        console.warn("Could not decode attachment buffer:", e);
      }
    }

    const lead = await prisma.consultancyLead.create({
      data: {
        fullName: parsed.data.fullName,
        companyOrg: parsed.data.companyOrg,
        phone: parsed.data.phone,
        email: parsed.data.email,
        countryCity: parsed.data.countryCity,
        applicantType: parsed.data.applicantType,
        sector: parsed.data.sector,
        serviceInterested: parsed.data.serviceInterested,
        needDescription: parsed.data.needDescription,
        businessDetails: parsed.data.businessDetails,
        investmentSize: parsed.data.investmentSize,
        timeline: parsed.data.timeline,
        documentUrl:
          parsed.data.documentUrl ||
          (parsed.data.attachmentName ? `attached:${parsed.data.attachmentName}` : null),
        preferredMode: parsed.data.preferredMode,
        disclaimerAccepted: parsed.data.disclaimerAccepted,
      },
      select: { id: true, createdAt: true },
    });

    // ── Fire-and-forget emails ──────────────────────────────────────

    // 1. Admin notification → consultancy@tradethiopia.com with attachment
    const adminEmail = consultancyAdminNotificationEmail({
      applicationId: lead.id,
      fullName: parsed.data.fullName,
      companyOrg: parsed.data.companyOrg,
      phone: parsed.data.phone,
      email: parsed.data.email,
      countryCity: parsed.data.countryCity,
      applicantType: parsed.data.applicantType,
      sector: parsed.data.sector,
      serviceInterested: parsed.data.serviceInterested,
      needDescription: parsed.data.needDescription,
      businessDetails: parsed.data.businessDetails,
      investmentSize: parsed.data.investmentSize,
      timeline: parsed.data.timeline,
      preferredMode: parsed.data.preferredMode,
      submittedAt: lead.createdAt.toISOString(),
      attachmentName: parsed.data.attachmentName,
      documentUrl: parsed.data.documentUrl || undefined,
      disclaimerAccepted: parsed.data.disclaimerAccepted,
    });

    const adminEmailSent = await sendTransactionalEmailAndWait({
      kind: "consultancy.admin-notify",
      to: process.env.CONSULTANCY_EMAIL || "consultancy@tradethiopia.com",
      replyTo: parsed.data.email,
      subject: adminEmail.subject,
      html: adminEmail.html,
      attachments: emailAttachments,
    });

    if (!adminEmailSent) {
      await prisma.consultancyLead.update({
        where: { id: lead.id },
        data: {
          emailDeliveryError: "Admin notification delivery failed or SMTP is not configured.",
        },
      });
      return NextResponse.json(
        {
          error:
            "Your application was saved, but email delivery could not be confirmed. Please contact consultancy@tradethiopia.com and quote the reference below.",
          applicationId: lead.id,
        },
        { status: 503 }
      );
    }

    await prisma.consultancyLead.update({
      where: { id: lead.id },
      data: { adminEmailSentAt: new Date(), emailDeliveryError: null },
    });

    // 2. Applicant auto-confirmation
    const confirmEmail = consultancyApplicantConfirmationEmail({
      fullName: parsed.data.fullName,
      serviceInterested: parsed.data.serviceInterested,
    });

    const confirmationEmailSent = await sendTransactionalEmailAndWait({
      kind: "consultancy.applicant-confirm",
      to: parsed.data.email,
      subject: confirmEmail.subject,
      html: confirmEmail.html,
    });

    if (confirmationEmailSent) {
      await prisma.consultancyLead.update({
        where: { id: lead.id },
        data: { confirmationEmailSentAt: new Date() },
      });
    }

    return NextResponse.json(
      {
        success: true,
        applicationId: lead.id,
        message:
          "Thank you for contacting TradeEthiopia Consultancy. We have received your consultation request. Our team will review the information provided and contact you regarding the appropriate next step.",
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Consultancy application submission error:", error);
    return NextResponse.json(
      { error: "Failed to process your application. Please try again or contact support." },
      { status: 500 }
    );
  }
}
