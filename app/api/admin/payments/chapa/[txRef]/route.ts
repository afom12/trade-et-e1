import { NextResponse } from "next/server";
import { requireAdminPermission } from "@/lib/new-pkgcontroller/rbac";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { ChapaApiError, ChapaConfigurationError, chapaTransactionReferenceSchema } from "@/lib/payments/chapa";
import { chapaAdminActionSchema, runChapaAdminAction } from "@/lib/payments/chapa/admin";

export const runtime = "nodejs";

/**
 * POST /api/admin/payments/chapa/{txRef}
 * Body: { action: "reverify" } | { action: "resolve", note } |
 *       { action: "refund", reason, amount?, revokeAccess? }
 */
export async function POST(request: Request, context: { params: Promise<{ txRef: string }> }) {
  const auth = await requireAdminPermission("PAYMENT_MANAGE");
  if (auth.error) return auth.error;

  const reference = chapaTransactionReferenceSchema.safeParse((await context.params).txRef);
  if (!reference.success) return NextResponse.json({ error: "Invalid transaction reference." }, { status: 400 });
  const action = chapaAdminActionSchema.safeParse(await request.json().catch(() => null));
  if (!action.success) {
    return NextResponse.json({ error: action.error.issues[0]?.message ?? "Invalid action." }, { status: 400 });
  }

  try {
    const payment = await runChapaAdminAction(reference.data, auth.session.user.id, action.data);
    return NextResponse.json({ status: payment.status, transactionReference: payment.transactionReference });
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof ChapaApiError) {
      return NextResponse.json({ error: `Chapa: ${error.message}` }, { status: 502 });
    }
    if (error instanceof ChapaConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Chapa admin action failed:", error);
    return NextResponse.json({ error: "The action could not be completed." }, { status: 500 });
  }
}
