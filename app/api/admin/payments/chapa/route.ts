import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/new-pkgcontroller/rbac";
import { chapaAdminFilters, listChapaPayments } from "@/lib/payments/chapa/admin";

export const runtime = "nodejs";

const querySchema = z.object({
  status: z.enum(chapaAdminFilters).default("NEEDS_REVIEW"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(100).optional(),
});

/** GET /api/admin/payments/chapa — Chapa payment ledger for operators. */
export async function GET(request: Request) {
  const auth = await requireAdminPermission("REVENUE_VIEW");
  if (auth.error) return auth.error;

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid filter." }, { status: 400 });
  }
  const { status, page, limit, q } = parsed.data;
  return NextResponse.json(await listChapaPayments(status, page, limit, q || undefined));
}
