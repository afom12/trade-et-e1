import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { towerEnquiryUpdateSchema } from "@/lib/validation/tower-investment";

export async function PATCH(request: Request, context: { params: Promise<{ enquiryId: string }> }) {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;
  const parsed = towerEnquiryUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update." }, { status: 400 });
  const { enquiryId } = await context.params;
  const existing = await prisma.towerInvestorEnquiry.findUnique({ where: { id: enquiryId }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  const enquiry = await prisma.towerInvestorEnquiry.update({
    where: { id: enquiryId },
    data: { ...parsed.data, nextFollowUpAt: parsed.data.nextFollowUpAt ? new Date(parsed.data.nextFollowUpAt) : parsed.data.nextFollowUpAt },
  });
  return NextResponse.json({ enquiry });
}
