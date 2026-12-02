import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/require-admin";

export async function GET() {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  return NextResponse.json({ authorized: true });
}
