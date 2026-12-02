import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { chapaTransactionReferenceSchema } from "@/lib/payments/chapa";
import { chapaReturnDestination, referenceFromReturnUrl } from "@/lib/payments/chapa/return-flow";

export const runtime = "nodejs";

/** Without a reference, the payer's latest checkout this recent is the one they return from. */
const LATEST_CHECKOUT_MS = 3 * 60 * 60_000;

/**
 * The fixed Return URL configured in the Chapa dashboard
 * (`/api/payments/chapa/return`). Chapa adds the transaction reference to the
 * address; if it is missing, the signed-in payer's latest checkout is used.
 */
export async function GET(req: NextRequest) {
  const parsed = chapaTransactionReferenceSchema.safeParse(referenceFromReturnUrl(req.url));
  let reference = parsed.success ? parsed.data : null;
  if (!reference) {
    const session = await auth.api.getSession({ headers: req.headers }).catch(() => null);
    if (session?.user?.id) {
      const latest = await prisma.chapaPaymentIntent.findFirst({
        where: { userId: session.user.id, createdAt: { gt: new Date(Date.now() - LATEST_CHECKOUT_MS) }, checkoutUrl: { not: null } },
        orderBy: { createdAt: "desc" },
        select: { transactionReference: true },
      });
      reference = latest?.transactionReference ?? null;
    }
  }
  if (!reference) return NextResponse.redirect(new URL("/mydashboard", req.nextUrl.origin));
  return NextResponse.redirect(new URL(await chapaReturnDestination(req, reference), req.nextUrl.origin));
}
