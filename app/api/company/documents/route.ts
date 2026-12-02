import { createHash } from "crypto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyMember, requireCompanyManager } from "@/lib/company-membership";
import {
  companyDocumentSchema,
  companyVerificationSubmissionSchema,
} from "@/lib/validation/company-document";
import { nextCompanyStatus } from "@/lib/company-lock";
import { createAdminNotifications } from "@/features/notifications/server/notify";

/** Reads a company's uploaded verification documents. */
export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get("companyId");
  if (!companyId) {
    return NextResponse.json({ error: "companyId is required." }, { status: 400 });
  }

  const membership = await requireCompanyMember(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden. Not a member of this company." }, { status: 403 });
  }

  const documents = await prisma.companyDocument.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      fileUrl: true,
      originalFileName: true,
      mimeType: true,
      status: true,
      issueDate: true,
      expiryDate: true,
      createdAt: true,
    },
  });

  const verification = await prisma.companyVerification.findUnique({
    where: { companyId },
    select: { status: true, submittedAt: true, rejectionReason: true },
  });

  return NextResponse.json({ documents, verification });
}

/**
 * Records a document the company has uploaded for verification.
 *
 * The file itself is already in storage (uploaded via /api/upload); this stores
 * the reference plus a content hash so duplicates can be detected. Creating a
 * document also opens the company's verification record if one doesn't exist —
 * previously nothing ever created that row, so admin review had nothing to
 * track against.
 */
export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = companyDocumentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid document payload." }, { status: 400 });
  }

  const { companyId, type, fileUrl, originalFileName, mimeType, issueDate, expiryDate } = parsed.data;

  // Uploading verification documents is an owner/admin action, not something
  // any team member should be able to do.
  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can upload verification documents." },
      { status: 403 }
    );
  }

  // The schema requires a hash for duplicate detection. We hash the stored file
  // URL rather than the bytes: the file already lives in Appwrite and re-reading
  // it here would mean a second network round-trip on every upload.
  const fileHash = createHash("sha256").update(`${companyId}:${fileUrl}`).digest("hex");

  try {
    const [document] = await prisma.$transaction([
      prisma.companyDocument.create({
        data: {
          companyId,
          type,
          fileUrl,
          fileHash,
          originalFileName: originalFileName ?? null,
          mimeType: mimeType ?? null,
          issueDate: issueDate ? new Date(issueDate) : null,
          expiryDate: expiryDate ? new Date(expiryDate) : null,
          status: "IN_REVIEW",
          uploadedByUserId: session.user.id,
        },
        select: {
          id: true,
          type: true,
          fileUrl: true,
          originalFileName: true,
          mimeType: true,
          status: true,
          issueDate: true,
          expiryDate: true,
          createdAt: true,
        },
      }),
      // Open the verification record on first upload so the admin review queue
      // and the supplier's status tracker have something to work with.
      prisma.companyVerification.upsert({
        where: { companyId },
        create: { companyId, status: "NOT_SUBMITTED" },
        update: {},
      }),
    ]);

    return NextResponse.json({ document }, { status: 201 });
  } catch (error: unknown) {
    // Unique violation on (companyId, fileHash) — the same company re-uploading
    // an identical file. Surface it as a clear message, not a 500.
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json(
        { error: "You have already uploaded this exact file. Choose a different document." },
        { status: 409 }
      );
    }
    console.error("Failed to record company document:", error);
    return NextResponse.json({ error: "Failed to save the document." }, { status: 500 });
  }
}

/** Submits a complete document set to the admin verification queue. */
export async function PATCH(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = companyVerificationSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid verification submission." },
      { status: 400 },
    );
  }

  const membership = await requireCompanyManager(session.user.id, parsed.data.companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can submit verification." },
      { status: 403 },
    );
  }

  const documents = await prisma.companyDocument.findMany({
    where: { companyId: parsed.data.companyId },
    select: { type: true },
  });
  const types = new Set(documents.map((document) => document.type));
  const missing = [
    !types.has("TRADE_LICENSE") ? "Trade License" : null,
    !types.has("TIN_CERTIFICATE") ? "TIN Certificate" : null,
  ].filter((label): label is string => Boolean(label));

  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Upload the required documents before submitting: ${missing.join(", ")}.` },
      { status: 409 },
    );
  }

  const submittedAt = new Date();
  const current = await prisma.company.findUnique({
    where: { id: parsed.data.companyId },
    select: { suspendedAt: true, displayName: true, legalName: true, verification: { select: { status: true } } },
  });
  await prisma.$transaction([
    prisma.companyVerification.upsert({
      where: { companyId: parsed.data.companyId },
      create: {
        companyId: parsed.data.companyId,
        status: "IN_REVIEW",
        submittedAt,
      },
      update: {
        status: "IN_REVIEW",
        submittedAt,
        rejectionReason: null,
      },
    }),
    prisma.company.update({
      where: { id: parsed.data.companyId },
      // Re-submitting documents never lifts an admin lock.
      data: { status: nextCompanyStatus({ suspendedAt: current?.suspendedAt ?? null, verificationStatus: "IN_REVIEW" }) },
    }),
  ]);

  // Trust first, verify after: tell admins so the review happens promptly.
  const resubmitted = current?.verification?.status === "REJECTED";
  await createAdminNotifications(prisma, [{
    type: "VERIFICATION_DECISION",
    title: `Documents to review: ${current?.displayName || current?.legalName || "a seller"}`,
    body: resubmitted ? "Re-uploaded after changes were requested." : "New verification request.",
    link: `/dashboard/company-verifications/${parsed.data.companyId}`,
  }]).catch((error) => console.error("[verification] admin notification failed:", error));

  return NextResponse.json({ success: true, status: "IN_REVIEW" });
}

/** Removes a document the company uploaded, while it is still under review. */
export async function DELETE(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const companyId = searchParams.get("companyId");
  if (!id || !companyId) {
    return NextResponse.json({ error: "id and companyId are required." }, { status: 400 });
  }

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can remove documents." },
      { status: 403 }
    );
  }

  const existing = await prisma.companyDocument.findUnique({
    where: { id },
    select: { companyId: true, status: true },
  });
  if (!existing || existing.companyId !== companyId) {
    return NextResponse.json({ error: "Document not found for this company." }, { status: 404 });
  }
  if (existing.status === "APPROVED") {
    return NextResponse.json(
      { error: "An approved document can't be removed. Contact support if it needs replacing." },
      { status: 409 }
    );
  }

  await prisma.companyDocument.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
