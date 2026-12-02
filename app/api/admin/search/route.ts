import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";

const RESULTS_PER_GROUP = 5;

export async function GET(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ companies: [], users: [], leads: [] });
  }

  const insensitive = { contains: q, mode: "insensitive" as const };

  const [companies, users, leads] = await Promise.all([
    prisma.company.findMany({
      where: { OR: [{ displayName: insensitive }, { legalName: insensitive }, { email: insensitive }] },
      select: { id: true, displayName: true, legalName: true },
      take: RESULTS_PER_GROUP,
    }),
    prisma.user.findMany({
      where: { OR: [{ name: insensitive }, { email: insensitive }] },
      select: { id: true, name: true, email: true },
      take: RESULTS_PER_GROUP,
    }),
    prisma.lead.findMany({
      where: { OR: [{ name: insensitive }, { itemRequested: insensitive }, { phone: insensitive }] },
      select: { id: true, name: true, itemRequested: true },
      take: RESULTS_PER_GROUP,
    }),
  ]);

  return NextResponse.json({ companies, users, leads });
}
