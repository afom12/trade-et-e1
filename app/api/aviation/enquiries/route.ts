import { NextResponse } from "next/server";

import { AviationRequestType } from "@/app/generated/prisma/client";
import { AVIATION_HONEYPOT_FIELD as HONEYPOT_FIELD, AVIATION_SUCCESS_MESSAGE } from "@/features/aviation/aviation-config";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { sendTransactionalEmailAndWait } from "@/lib/email/send";
import { aviationAdminNotificationEmail, aviationSubmitterConfirmationEmail } from "@/lib/email/templates";
import prisma from "@/lib/prisma";
import { AppwriteUploadError, uploadFileToAppwrite } from "@/lib/storage/appwrite-upload";
import { aviationSubmissionSchema, detectAviationFileType, validateAviationFileList } from "@/lib/validation/aviation";

const requestTypeMap: Record<string, AviationRequestType> = {
  requirement: AviationRequestType.REQUIREMENT,
  listing: AviationRequestType.LISTING,
  enquiry: AviationRequestType.ENQUIRY,
};

function aviationAdminRecipient() {
  return process.env.AVIATION_ADMIN_EMAIL || process.env.ADMIN_EMAIL || process.env.SMTP_USER || process.env.GMAIL || "";
}

/**
 * POST /api/aviation/enquiries — public Aviation & Aircraft enquiry form.
 *
 * Multipart body: the form fields plus up to five `documents` files. Every
 * submission is stored as PENDING and only reaches the public listings page
 * after an administrator curates and approves a listing. No payment is taken.
 */
export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
  }

  // Bots fill every field; humans never see this one. Pretend success so the
  // bot has no signal to adapt to, but store nothing.
  const honeypot = formData.get(HONEYPOT_FIELD);
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return NextResponse.json({ success: true, message: AVIATION_SUCCESS_MESSAGE }, { status: 201 });
  }

  const fields: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && key !== HONEYPOT_FIELD) fields[key] = value;
  }
  const parsed = aviationSubmissionSchema.safeParse(fields);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid submission." }, { status: 400 });
  }

  const files = formData
    .getAll("documents")
    .filter((value): value is File => value instanceof File && value.size > 0);
  const fileError = validateAviationFileList(files);
  if (fileError) {
    return NextResponse.json({ error: fileError }, { status: 400 });
  }
  for (const file of files) {
    const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (detectAviationFileType(header) !== file.type) {
      return NextResponse.json({ error: `"${file.name}" does not look like a valid PDF, JPG or PNG file.` }, { status: 400 });
    }
  }

  try {
    const rateLimit = await consumeApiRateLimit({
      namespace: "aviation-enquiry",
      identity: getRequestIdentity(request),
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
      );
    }

    const data = parsed.data;
    const listing = data.listingId
      ? await prisma.aviationListing.findUnique({
          where: { id: data.listingId },
          select: { id: true, title: true },
        })
      : null;

    let documents: Array<{ name: string; url: string }> = [];
    try {
      documents = await Promise.all(
        files.map(async (file) => ({ name: file.name.slice(0, 255), url: (await uploadFileToAppwrite(file, "aviation")).url })),
      );
    } catch (error) {
      if (!(error instanceof AppwriteUploadError)) console.error("Aviation document upload failed:", error);
      return NextResponse.json(
        { error: "We could not store your documents. Please try again, or submit without attachments." },
        { status: 502 },
      );
    }

    const submission = await prisma.aviationSubmission.create({
      data: {
        requestType: requestTypeMap[data.requestType],
        nameCompany: data.nameCompany,
        country: data.country,
        email: data.email,
        phone: data.phone,
        aircraftOrService: data.aircraftOrService,
        dealType: data.dealType,
        budgetRange: data.budgetRange,
        requiredDate: data.requiredDate ? new Date(`${data.requiredDate}T00:00:00.000Z`) : undefined,
        message: data.message,
        listingId: listing?.id,
        documentUrls: documents.map((document) => document.url),
        documentNames: documents.map((document) => document.name),
      },
      select: { id: true, createdAt: true },
    });

    // The submission is safely stored and visible in the admin dashboard, so
    // email problems are recorded for follow-up rather than failing the user.
    const adminEmail = aviationAdminNotificationEmail({
      submissionId: submission.id,
      requestType: data.requestType,
      nameCompany: data.nameCompany,
      country: data.country,
      email: data.email,
      phone: data.phone,
      aircraftOrService: data.aircraftOrService,
      dealType: data.dealType,
      budgetRange: data.budgetRange,
      requiredDate: data.requiredDate,
      message: data.message,
      listingId: listing?.id,
      listingTitle: listing?.title,
      documents,
      submittedAt: submission.createdAt.toISOString(),
    });
    const adminEmailSent = await sendTransactionalEmailAndWait({
      kind: "aviation.admin-notify",
      to: aviationAdminRecipient(),
      replyTo: data.email,
      subject: adminEmail.subject,
      html: adminEmail.html,
    });

    const confirmation = aviationSubmitterConfirmationEmail({
      nameCompany: data.nameCompany,
      aircraftOrService: data.aircraftOrService,
      submissionId: submission.id,
    });
    const confirmationSent = await sendTransactionalEmailAndWait({
      kind: "aviation.submitter-confirm",
      to: data.email,
      subject: confirmation.subject,
      html: confirmation.html,
    });

    await prisma.aviationSubmission.update({
      where: { id: submission.id },
      data: {
        adminEmailSentAt: adminEmailSent ? new Date() : null,
        confirmationEmailSentAt: confirmationSent ? new Date() : null,
        emailDeliveryError: adminEmailSent ? null : "Admin notification delivery failed or SMTP is not configured.",
      },
    });

    return NextResponse.json(
      { success: true, submissionId: submission.id, message: AVIATION_SUCCESS_MESSAGE },
      { status: 201 },
    );
  } catch (error) {
    console.error("Aviation submission error:", error);
    return NextResponse.json(
      { error: "We could not process your submission. Please try again shortly." },
      { status: 500 },
    );
  }
}
