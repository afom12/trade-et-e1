import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { requireCompanyManager } from "@/lib/company-membership";
import prisma from "@/lib/prisma";
import {
  chapaTransactionReferenceSchema,
  reconcileChapaPackagePayment,
} from "@/lib/payments/chapa";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ txRef: string }> },
) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = chapaTransactionReferenceSchema.safeParse((await context.params).txRef);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transaction reference." }, { status: 400 });
  }

  const intent = await prisma.chapaPaymentIntent.findUnique({
    where: { transactionReference: parsed.data },
    select: { userId: true, companyId: true },
  });
  if (!intent) return NextResponse.json({ error: "Payment not found." }, { status: 404 });

  const authorized = intent.userId === session.user.id ||
    Boolean(intent.companyId && await requireCompanyManager(session.user.id, intent.companyId));
  if (!authorized) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const payment = await reconcileChapaPackagePayment(parsed.data);
    return NextResponse.json({
      transactionReference: payment.transactionReference,
      status: payment.status,
      purpose: payment.purpose,
      packageId: payment.packageId || payment.newPkgPlanIds?.[0] || null,
      amount: payment.amount.toString(),
      currency: payment.currency,
      paidAt: payment.paidAt,
    });
  } catch (error) {
    console.error("Chapa transaction reconciliation failed:", error);
    return NextResponse.json({ error: "Payment status could not be confirmed." }, { status: 502 });
  }
}
