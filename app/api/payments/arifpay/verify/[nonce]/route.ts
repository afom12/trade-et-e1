import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { requireCompanyManager } from "@/lib/company-membership";
import prisma from "@/lib/prisma";
import { arifpayNonceSchema } from "@/lib/payments/arifpay/schemas";
import { reconcileArifpayPackagePayment } from "@/lib/payments/arifpay/package-payments";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ nonce: string }> },
) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { nonce } = await context.params;
  const parsed = arifpayNonceSchema.safeParse(nonce);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transaction nonce." }, { status: 400 });
  }

  const intent = await prisma.arifpayPaymentIntent.findUnique({
    where: { nonce: parsed.data },
    select: { userId: true, companyId: true },
  });
  if (!intent) return NextResponse.json({ error: "Payment not found." }, { status: 404 });

  const authorized =
    intent.userId === session.user.id ||
    Boolean(intent.companyId && (await requireCompanyManager(session.user.id, intent.companyId)));
  if (!authorized) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const payment = await reconcileArifpayPackagePayment(parsed.data);
    return NextResponse.json({
      nonce: payment.nonce,
      status: payment.status,
      purpose: payment.purpose,
      packageId: payment.packageId || payment.newPkgPlanIds?.[0] || null,
      amount: payment.amount.toString(),
      currency: payment.currency,
      paidAt: payment.paidAt,
    });
  } catch (error) {
    console.error("ArifPay transaction reconciliation failed:", error);
    return NextResponse.json({ error: "Payment status could not be confirmed." }, { status: 502 });
  }
}
