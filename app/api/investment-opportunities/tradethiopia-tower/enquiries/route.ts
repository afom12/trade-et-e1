import { NextResponse } from "next/server";

import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { sendTransactionalEmailAndWait } from "@/lib/email/send";
import { towerInvestorAcknowledgementEmail, towerInvestorAdminEmail } from "@/lib/email/templates";
import prisma from "@/lib/prisma";
import { towerInvestorEnquirySchema } from "@/lib/validation/tower-investment";

const SUCCESS = "Thank you. Your confidential expression of interest has been received.";

export function towerInvestmentAdminRecipient() {
  return process.env.TOWER_INVESTMENT_ADMIN_EMAIL
    || process.env.ADMIN_EMAIL
    || process.env.SMTP_USER
    || process.env.GMAIL
    || "";
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (body?.website) return NextResponse.json({ success: true, message: SUCCESS }, { status: 201 });

  const parsed = towerInvestorEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid submission." }, { status: 400 });
  }

  const rateLimit = await consumeApiRateLimit({
    namespace: "tower-investor-enquiry",
    identity: getRequestIdentity(request),
    limit: 4,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Too many submissions. Please try again later." }, {
      status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
    });
  }

  try {
    const data = parsed.data;
    const enquiry = await prisma.towerInvestorEnquiry.create({
      data: { ...data, phone: data.phone || null, jobTitle: data.jobTitle || null },
      select: { id: true },
    });
    const adminEmail = towerInvestorAdminEmail({ id: enquiry.id, ...data });
    const acknowledgement = towerInvestorAcknowledgementEmail({
      id: enquiry.id, fullName: data.fullName, investmentCategory: data.investmentCategory,
    });
    const [adminSent, confirmationSent] = await Promise.all([
      sendTransactionalEmailAndWait({
        kind: "tower-investor.admin-notify",
        to: towerInvestmentAdminRecipient(),
        replyTo: data.email, ...adminEmail,
      }),
      sendTransactionalEmailAndWait({ kind: "tower-investor.acknowledgement", to: data.email, ...acknowledgement }),
    ]);
    await prisma.towerInvestorEnquiry.update({
      where: { id: enquiry.id },
      data: {
        adminEmailSentAt: adminSent ? new Date() : null,
        confirmationEmailSentAt: confirmationSent ? new Date() : null,
        emailDeliveryError: adminSent && confirmationSent ? null : "One or more email notifications were not delivered.",
      },
    });
    return NextResponse.json({ success: true, reference: enquiry.id, message: SUCCESS }, { status: 201 });
  } catch (error) {
    console.error("Tower investor enquiry failed:", error);
    return NextResponse.json({ error: "We could not save your enquiry. Please try again." }, { status: 500 });
  }
}
