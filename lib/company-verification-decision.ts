import { revalidateTag } from "next/cache";

import prisma from "@/lib/prisma";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { nextCompanyStatus, type VerificationStatus } from "@/lib/company-lock";
import { resolveCompanyNotifyEmail } from "@/lib/company-notify";
import { sendTransactionalEmail } from "@/lib/email/send";
import { companyVerificationDecisionEmail } from "@/lib/email/templates";
import { notifyCompanyMembers } from "@/features/notifications/server/notify";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

function mapDecisionType(status: VerificationStatus) {
  if (status === "APPROVED") return "MANUAL_APPROVED";
  if (status === "REJECTED") return "MANUAL_REJECTED";
  if (status === "ESCALATED") return "MANUAL_ESCALATED";
  return null;
}

function mapCheckResult(status: VerificationStatus) {
  if (status === "APPROVED") return "PASS";
  if (status === "REJECTED") return "FAIL";
  return "WARNING";
}

/**
 * Records an admin verification decision for one company, in one
 * transaction: the verification status, the company status (a seller lock
 * always stays), a decision record and a manual check on every document.
 * Approval requires at least one document and a PASS as the latest check on
 * every document. Approved, rejected and escalated companies are notified.
 *
 * Used by the single-company review page and by bulk actions, so both follow
 * exactly the same rules. Throws HttpError(404 | 409) for refusals.
 */
export async function applyVerificationDecision(input: {
  companyId: string;
  status: VerificationStatus;
  reason?: string | null;
  adminId: string;
  /** Bulk callers refresh the homepage cache once at the end instead. */
  revalidate?: boolean;
}) {
  const { companyId, status, adminId } = input;
  const reason = input.reason?.trim() || null;

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, displayName: true, legalName: true, suspendedAt: true },
  });
  if (!company) throw new HttpError(404, "Company not found.");

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    if (status === "APPROVED") {
      const documents = await tx.companyDocument.findMany({
        where: { companyId },
        select: { id: true, checks: { orderBy: { createdAt: "desc" }, take: 1, select: { result: true } } },
      });
      if (documents.length === 0) {
        throw new HttpError(409, "Company cannot be approved until documents are uploaded and passed.");
      }
      if (documents.some((document) => document.checks[0]?.result !== "PASS")) {
        throw new HttpError(409, "All documents must have a PASS verification check before approval.");
      }
    }

    const verification = await tx.companyVerification.upsert({
      where: { companyId },
      create: {
        companyId,
        status,
        reviewedByUserId: adminId,
        reviewedAt: now,
        submittedAt: status === "NOT_SUBMITTED" ? null : now,
        rejectionReason: status === "REJECTED" ? reason : null,
      },
      update: {
        status,
        reviewedByUserId: adminId,
        reviewedAt: now,
        submittedAt: status === "NOT_SUBMITTED" ? null : now,
        rejectionReason: status === "REJECTED" ? reason : null,
      },
      select: { id: true },
    });

    await tx.company.update({
      where: { id: companyId },
      // A lock stays in place whatever the documents decision.
      data: { status: nextCompanyStatus({ suspendedAt: company.suspendedAt, verificationStatus: status }) },
    });

    const decisionType = mapDecisionType(status);
    if (decisionType) {
      await tx.verificationDecision.create({
        data: { companyVerificationId: verification.id, decisionType, reason, decidedByUserId: adminId },
      });
    }

    const documents = await tx.companyDocument.findMany({ where: { companyId }, select: { id: true } });
    if (documents.length > 0) {
      await tx.verificationCheck.createMany({
        data: documents.map((document) => ({
          companyDocumentId: document.id,
          checkName: "MANUAL_REVIEW_STATUS",
          result: mapCheckResult(status),
          score: status === "APPROVED" ? 1 : status === "REJECTED" ? 0 : 0.6,
          details: reason || `Status updated to ${status}.`,
        })),
      });
    }
  });

  if (input.revalidate !== false) revalidateTag(HOMEPAGE_CACHE_TAGS.suppliers, "max");

  // Only tell the company about outcomes that mean something to them;
  // internal moves back to IN_REVIEW/NOT_SUBMITTED aren't worth an email.
  if (status === "APPROVED" || status === "REJECTED" || status === "ESCALATED") {
    // Changes requested: land on Documents, where the seller re-uploads.
    const dashboardPath = status === "REJECTED" ? "/mydashboard/seller/documents" : "/mydashboard/seller/verification-status";

    const to = await resolveCompanyNotifyEmail(companyId);
    if (to) {
      const { subject, html } = companyVerificationDecisionEmail({
        companyName: company.displayName || company.legalName,
        status,
        reason,
        dashboardPath,
      });
      sendTransactionalEmail({ to, subject, html, kind: "verification.decision" });
    } else {
      console.warn(`[email:verification.decision] no reachable address for company ${companyId}`);
    }

    notifyCompanyMembers(companyId, {
      type: "VERIFICATION_DECISION",
      title:
        status === "APPROVED"
          ? "Your company is verified"
          : status === "REJECTED"
            ? "Please update your documents"
            : "Verification escalated for review",
      body: reason || undefined,
      link: dashboardPath,
    });
  }
}
