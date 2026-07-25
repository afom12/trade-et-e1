import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";

export async function GET() {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const [b2bPending, localPending] = await Promise.all([
    prisma.b2bProduct.count({ where: { status: "PENDING" } }),
    prisma.localProduct.count({ where: { status: "PENDING" } }),
  ]);

  return NextResponse.json({ products: b2bPending + localPending });
}
