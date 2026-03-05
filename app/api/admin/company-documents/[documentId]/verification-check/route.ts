import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createDocumentVerificationCheckSchema } from "@/lib/validation/admin-document-verification-check";

const adminUserIds = (process.env.BETTER_AUTH_ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

type RouteContext = {
  params: Promise<{
    documentId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { documentId } = await context.params;

    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role?: string | null };
    const isAdmin = user.role?.toLowerCase() === "admin" || adminUserIds.includes(user.id);
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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
      select: { id: true },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const check = await prisma.verificationCheck.create({
      data: {
        companyDocumentId: documentId,
        checkName: "MANUAL_DOCUMENT_REVIEW",
        result: parsed.data.result,
        // Persist normalized score to match Decimal(5,4) schema expectations (0.0000 - 1.0000).
        score: parsed.data.score == null ? undefined : Number((parsed.data.score / 10).toFixed(4)),
        details: parsed.data.details || null,
      },
      select: {
        id: true,
      },
    });

    return NextResponse.json({ success: true, checkId: check.id }, { status: 201 });
  } catch (error) {
    console.error("Create document verification check failed:", error);
    return NextResponse.json({ error: "Failed to create verification check." }, { status: 500 });
  }
}
