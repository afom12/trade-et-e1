import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { createDocumentVerificationCheckSchema } from "@/lib/validation/admin-document-verification-check";
import { resolveCompanyNotifyEmail } from "@/lib/company-notify";
import { sendTransactionalEmail } from "@/lib/email/send";
import { documentDecisionEmail } from "@/lib/email/templates";
import { DOCUMENT_TYPE_LABELS, type DocumentTypeInput } from "@/lib/validation/company-document";

type RouteContext = {
  params: Promise<{
    documentId: string;
  }>;
};

/** A review outcome maps onto the document's own status. */
function statusForResult(result: "PASS" | "FAIL" | "WARNING") {
  if (result === "PASS") return "APPROVED" as const;
  if (result === "FAIL") return "REJECTED" as const;
  return "ESCALATED" as const;
}

/** Suppliers manage documents from the dashboard matching their business track. */
function documentsPathForTrack(track: string) {
  return track === "local_ecommerce"
    ? "/mydashboard/local/documents"
    : "/mydashboard/international-b2b/documents";
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;

    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = createDocumentVerificationCheckSchema.safeParse({
      ...(body ?? {}),
      score: body?.score === "" || body?.score == null ? undefined : Number(body?.score),
    });

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload." }, { status: 400 });
    }

    const document = await prisma.companyDocument.findUnique({
      where: { id: documentId },
      select: {
        id: true,
        type: true,
        originalFileName: true,
        companyId: true,
        company: { select: { displayName: true, legalName: true, businessTrack: true } },
      },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const nextStatus = statusForResult(parsed.data.result);

    // Record the check AND reflect the outcome on the document itself, so the
    // supplier's dashboard stops showing it as permanently "under review".
    const [check] = await prisma.$transaction([
      prisma.verificationCheck.create({
        data: {
          companyDocumentId: documentId,
          checkName: "MANUAL_DOCUMENT_REVIEW",
          result: parsed.data.result,
          // Persist normalized score to match Decimal(5,4) schema expectations (0.0000 - 1.0000).
          score: parsed.data.score == null ? undefined : Number((parsed.data.score / 10).toFixed(4)),
          details: parsed.data.details || null,
        },
        select: { id: true },
      }),
      prisma.companyDocument.update({
        where: { id: documentId },
        data: { status: nextStatus },
      }),
    ]);

    // Notify the company. Fire-and-forget so a mail problem can't fail the review.
    const to = await resolveCompanyNotifyEmail(document.companyId);
    if (to) {
      const companyName = document.company.displayName || document.company.legalName;
      const documentLabel =
        DOCUMENT_TYPE_LABELS[document.type as DocumentTypeInput] ??
        document.originalFileName ??
        "verification document";

      const { subject, html } = documentDecisionEmail({
        companyName,
        documentLabel,
        result: parsed.data.result,
        details: parsed.data.details || null,
        dashboardPath: documentsPathForTrack(document.company.businessTrack),
      });

      sendTransactionalEmail({ to, subject, html, kind: "document.decision" });
    } else {
      console.warn(`[email:document.decision] no reachable address for company ${document.companyId}`);
    }

    return NextResponse.json({ success: true, checkId: check.id, documentStatus: nextStatus }, { status: 201 });
  } catch (error) {
    console.error("Create document verification check failed:", error);
    return NextResponse.json({ error: "Failed to create verification check." }, { status: 500 });
  }
}
