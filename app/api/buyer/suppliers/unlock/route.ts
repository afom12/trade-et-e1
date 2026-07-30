import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthApi } from "@/lib/require-auth";
import { unlockSupplierForBuyer, type UnlockFailureCode } from "@/lib/supplier-access";

const unlockSchema = z.object({
  companyId: z.string().min(1, "companyId is required."),
});

const STATUS_BY_CODE: Record<UnlockFailureCode, number> = {
  COMPANY_NOT_FOUND: 404,
  TRACK_UNSUPPORTED: 400,
  NO_PACKAGE: 403,
  DESK_CURATED: 403,
  QUOTA_EXHAUSTED: 409,
  CONFLICT: 409,
};

/**
 * Spends one supplier unlock from the signed-in buyer's active sourcing
 * package. This is the self-service counterpart to the admin-issued grants in
 * app/api/admin/supplier-grants — buyers pay for "N suppliers of your choice",
 * so they must be able to choose without waiting on an operator.
 */
export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = unlockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 }
    );
  }

  const result = await unlockSupplierForBuyer({
    userId: session.user.id,
    companyId: parsed.data.companyId,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, code: result.code, quota: result.quota },
      { status: STATUS_BY_CODE[result.code] }
    );
  }

  return NextResponse.json({
    success: true,
    alreadyUnlocked: result.alreadyUnlocked,
    grantId: result.grantId,
    quota: result.quota,
  });
}
