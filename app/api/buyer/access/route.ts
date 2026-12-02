import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { getBuyerAccessLevel } from "@/lib/buyer-access";

/**
 * Single source of truth for what the buyer dashboard may show and do.
 * The dashboard previously inferred this from /api/packages, which resolves
 * SELLER subscriptions by default and so never saw a buyer's package.
 */
export async function GET() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const access = await getBuyerAccessLevel(session.user.id);
  return NextResponse.json({ access });
}
