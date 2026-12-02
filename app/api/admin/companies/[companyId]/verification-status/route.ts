import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/require-admin";
import { updateCompanyVerificationSchema } from "@/lib/validation/admin-company-verification";
import { applyVerificationDecision } from "@/lib/company-verification-decision";
import { HttpError } from "@/lib/new-pkgcontroller/errors";

type RouteContext = {
  params: Promise<{
    companyId: string;
  }>;
};

/** Records a verification decision for one company (rules: lib/company-verification-decision.ts). */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { companyId } = await context.params;

    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;
    const adminId = (authResult.session.user as { id: string }).id;

    const body = await request.json().catch(() => null);
    const parsed = updateCompanyVerificationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload." }, { status: 400 });
    }

    await applyVerificationDecision({
      companyId,
      status: parsed.data.status,
      reason: parsed.data.rejectionReason,
      adminId,
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Update company verification failed:", error);
    return NextResponse.json({ error: "Failed to update verification status." }, { status: 500 });
  }
}
