import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { towerEnquiryStatusSchema } from "@/lib/validation/tower-investment";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;
  const params = new URL(request.url).searchParams;
  const status = towerEnquiryStatusSchema.safeParse(params.get("status"));
  const query = (params.get("q") ?? "").trim().slice(0, 120);
  const category = (params.get("category") ?? "").trim().slice(0, 120);
  const where = {
    ...(status.success ? { status: status.data } : {}),
    ...(category ? { investmentCategory: category } : {}),
    ...(query ? { OR: ["fullName", "email", "organization", "country"].map((field) => ({ [field]: { contains: query, mode: "insensitive" as const } })) } : {}),
  };
  try {
    const [enquiries, counts] = await Promise.all([
    prisma.towerInvestorEnquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: 500 }),
    prisma.towerInvestorEnquiry.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  return NextResponse.json({ enquiries, counts: Object.fromEntries(counts.map((item) => [item.status, item._count._all])) });
  } catch (error) {
    console.error("Tower investor queue failed:", error);
    return NextResponse.json({ error: "Investor enquiries are temporarily unavailable. Please retry or contact the site administrator." }, { status: 503 });
  }
}
