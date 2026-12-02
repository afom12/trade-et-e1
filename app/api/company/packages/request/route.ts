import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyManager } from "@/lib/company-membership";
import { packageRequestSchema } from "@/lib/validation/package-request";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { createLegacyPackageRequest } from "@/lib/seller-package-request";

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = packageRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const { companyId, packageId } = parsed.data;

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can request a package." },
      { status: 403 }
    );
  }

  let subscription;
  try {
    subscription = await createLegacyPackageRequest({ userId: session.user.id, companyId, packageId });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }

  return NextResponse.json({
    success: true,
    message: `Package request submitted for ${subscription.package.name}. Our sales team will review and contact you.`,
    subscription,
  });
}
