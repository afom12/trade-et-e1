import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { updateCompanyVerificationSchema } from "@/lib/validation/admin-company-verification";
import { resolveCompanyNotifyEmail } from "@/lib/company-notify";
import { sendTransactionalEmail } from "@/lib/email/send";
import { companyVerificationDecisionEmail } from "@/lib/email/templates";
import { notifyCompanyMembers } from "@/lib/notifications";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

type RouteContext = {
  params: Promise<{
    companyId: string;
  }>;
};

type VerificationStatus = "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED";

function mapCompanyStatus(status: "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED") {
  if (status === "APPROVED") return "VERIFIED";
  if (status === "REJECTED") return "REJECTED";
  if (status === "NOT_SUBMITTED") return "DRAFT";
  return "PENDING_VERIFICATION";
}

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

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { companyId } = await context.params;

    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;
    const { session } = authResult;
    const user = session.user as { id: string; role?: string | null };

    const body = await request.json().catch(() => null);
    const parsed = updateCompanyVerificationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload." }, { status: 400 });
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { id: true, displayName: true, legalName: true },
    });

    if (!company) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }

    const now = new Date();
    const status = parsed.data.status;
    const reason = parsed.data.rejectionReason?.trim();

    await prisma.$transaction(async (tx) => {
      if (status === "APPROVED") {
        const documents = await tx.companyDocument.findMany({
          where: { companyId },
          select: {
            id: true,
            checks: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { result: true },
            },
          },
        });

        if (documents.length === 0) {
          throw new Error("APPROVAL_REQUIRES_DOCUMENTS");
        }

        const hasNonPassingDocument = documents.some((document) => {
          const latestCheck = document.checks[0];
          return !latestCheck || latestCheck.result !== "PASS";
        });

        if (hasNonPassingDocument) {
          throw new Error("APPROVAL_REQUIRES_ALL_DOCUMENTS_PASS");
        }
      }

      const verification = await tx.companyVerification.upsert({
        where: { companyId },
        create: {
          companyId,
          status,
          reviewedByUserId: user.id,
          reviewedAt: now,
          submittedAt: status === "NOT_SUBMITTED" ? null : now,
          rejectionReason: status === "REJECTED" ? reason || null : null,
        },
        update: {
          status,
          reviewedByUserId: user.id,
          reviewedAt: now,
          submittedAt: status === "NOT_SUBMITTED" ? null : now,
          rejectionReason: status === "REJECTED" ? reason || null : null,
        },
        select: {
          id: true,
        },
      });

      await tx.company.update({
        where: { id: companyId },
        data: {
          status: mapCompanyStatus(status),
        },
      });

      const decisionType = mapDecisionType(status);
      if (decisionType) {
        await tx.verificationDecision.create({
          data: {
            companyVerificationId: verification.id,
            decisionType,
            reason: reason || null,
            decidedByUserId: user.id,
          },
        });
      }

      const documents = await tx.companyDocument.findMany({
        where: {
          companyId,
        },
        select: {
          id: true,
        },
      });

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

    revalidateTag(HOMEPAGE_CACHE_TAGS.suppliers, "max");

    // Only tell the company about outcomes that actually mean something to
    // them — internal moves back to IN_REVIEW/NOT_SUBMITTED aren't worth an email.
    if (status === "APPROVED" || status === "REJECTED" || status === "ESCALATED") {
      const dashboardPath = "/mydashboard/seller/verification-status";

      const to = await resolveCompanyNotifyEmail(companyId);
      if (to) {
        const { subject, html } = companyVerificationDecisionEmail({
          companyName: company.displayName || company.legalName,
          status,
          reason: reason || null,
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
              ? "Verification was rejected"
              : "Verification escalated for review",
        body: reason || undefined,
        link: dashboardPath,
      });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.message === "APPROVAL_REQUIRES_DOCUMENTS") {
      return NextResponse.json(
        { error: "Company cannot be approved until documents are uploaded and passed." },
        { status: 409 }
      );
    }

    if (error instanceof Error && error.message === "APPROVAL_REQUIRES_ALL_DOCUMENTS_PASS") {
      return NextResponse.json(
        { error: "All documents must have a PASS verification check before approval." },
        { status: 409 }
      );
    }

    console.error("Update company verification failed:", error);
    return NextResponse.json({ error: "Failed to update verification status." }, { status: 500 });
  }
}
