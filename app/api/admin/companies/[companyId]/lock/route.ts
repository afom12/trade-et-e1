import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/require-admin";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { lockReasonSchema } from "@/lib/company-lock";
import { lockCompany, unlockCompany } from "@/lib/company-lock-actions";

type RouteContext = { params: Promise<{ companyId: string }> };

const lockSchema = z.object({ reason: lockReasonSchema }).strict();

function errorResponse(error: unknown) {
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error("Seller lock change failed:", error);
  return NextResponse.json({ error: "The seller lock could not be changed. Please try again." }, { status: 500 });
}

/** Locks a seller: listings hidden, posting and messaging paused. Nothing is deleted. */
export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const parsed = lockSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "A reason is required." }, { status: 400 });
  }
  try {
    const { companyId } = await context.params;
    await lockCompany({ companyId, adminId: authResult.session.user.id, reason: parsed.data.reason });
    return NextResponse.json({ success: true, status: "SUSPENDED" });
  } catch (error) {
    return errorResponse(error);
  }
}

/** Unlocks a seller and restores everything the lock paused. */
export async function DELETE(_request: Request, context: RouteContext) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  try {
    const { companyId } = await context.params;
    await unlockCompany({ companyId, adminId: authResult.session.user.id });
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
