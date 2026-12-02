import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { applyVerificationDecision } from "@/lib/company-verification-decision";
import { lockCompany, unlockCompany } from "@/lib/company-lock-actions";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { bulkCompanyActionSchema } from "@/lib/validation/admin-company-bulk";

export const dynamic = "force-dynamic";

export type BulkCompanyResult = { companyId: string; name: string; ok: boolean; message: string };

/**
 * Applies one action to several companies. Each company is handled on its
 * own with the same rules as the single-company endpoints (verification
 * decision, lock, unlock), so one refusal never blocks or rolls back the
 * others; the response lists the outcome per company. Nothing is deleted.
 */
export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const adminId = (authResult.session.user as { id: string }).id;

  const parsed = bulkCompanyActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid bulk action." }, { status: 400 });
  }
  const { action, companyIds, reason } = parsed.data;

  const companies = await prisma.company.findMany({
    where: { id: { in: companyIds } },
    select: { id: true, displayName: true, legalName: true },
  });
  const nameOf = new Map(companies.map((c) => [c.id, c.displayName || c.legalName]));

  const results: BulkCompanyResult[] = [];
  for (const companyId of companyIds) {
    const name = nameOf.get(companyId) ?? "Unknown company";
    if (!nameOf.has(companyId)) {
      results.push({ companyId, name, ok: false, message: "Company not found." });
      continue;
    }
    try {
      if (action === "LOCK") {
        await lockCompany({ companyId, adminId, reason: reason ?? "" });
      } else if (action === "UNLOCK") {
        await unlockCompany({ companyId, adminId });
      } else {
        await applyVerificationDecision({ companyId, status: action, reason, adminId, revalidate: false });
      }
      results.push({ companyId, name, ok: true, message: "Done" });
    } catch (error) {
      if (error instanceof HttpError) {
        results.push({ companyId, name, ok: false, message: error.message });
      } else {
        console.error(`Bulk ${action} failed for company ${companyId}:`, error);
        results.push({ companyId, name, ok: false, message: "Could not be updated. Please try again." });
      }
    }
  }

  if (results.some((r) => r.ok)) revalidateTag(HOMEPAGE_CACHE_TAGS.suppliers, "max");

  const succeeded = results.filter((r) => r.ok).length;
  return NextResponse.json({ success: true, action, succeeded, failed: results.length - succeeded, results });
}
