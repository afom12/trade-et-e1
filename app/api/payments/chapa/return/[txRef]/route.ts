import { NextRequest, NextResponse } from "next/server";
import { chapaTransactionReferenceSchema } from "@/lib/payments/chapa";
import { chapaReturnDestination } from "@/lib/payments/chapa/return-flow";

export const runtime = "nodejs";

/**
 * Chapa browser return target set per checkout. It has no query string because
 * the hosted checkout may HTML-encode query separators.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ txRef: string }> },
) {
  const parsed = chapaTransactionReferenceSchema.safeParse((await context.params).txRef);
  if (!parsed.success) return NextResponse.redirect(new URL("/packages?payment=invalid", req.nextUrl.origin));
  return NextResponse.redirect(new URL(await chapaReturnDestination(req, parsed.data), req.nextUrl.origin));
}
