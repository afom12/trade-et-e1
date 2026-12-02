import { NextRequest, NextResponse } from "next/server";
import { arifpayNonceSchema } from "@/lib/payments/arifpay/schemas";
import { reconcileArifpayPackagePayment } from "@/lib/payments/arifpay/package-payments";
import { resolveArifpayReturnDestination } from "@/lib/payments/arifpay/return-flow";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ nonce: string }> },
) {
  const { nonce } = await context.params;
  const parsed = arifpayNonceSchema.safeParse(nonce);
  if (!parsed.success) {
    return NextResponse.redirect(new URL("/packages?payment=invalid", req.nextUrl.origin));
  }

  try {
    const intent = await prisma.arifpayPaymentIntent.findUnique({
      where: { nonce: parsed.data },
    });

    if (!intent) {
      return NextResponse.redirect(new URL("/packages?payment=invalid", req.nextUrl.origin));
    }

    let status = intent.status;
    try {
      const settled = await reconcileArifpayPackagePayment(intent.nonce);
      status = settled.status;
    } catch (e) {
      console.warn(`[arifpay] Could not reconcile return for ${intent.nonce}:`, e);
    }

    const destination = resolveArifpayReturnDestination({
      nonce: intent.nonce,
      purpose: intent.purpose,
      status,
      returnPath: intent.returnPath,
    });

    return NextResponse.redirect(new URL(destination, req.nextUrl.origin));
  } catch (err) {
    console.error("[arifpay] Return route error:", err);
    return NextResponse.redirect(new URL("/packages?payment=error", req.nextUrl.origin));
  }
}
