import { NextResponse } from "next/server";
import { sweepArifpayPayments } from "@/lib/payments/arifpay";
import { isCronRequestAuthorized } from "@/lib/subscription-reminders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isCronRequestAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await sweepArifpayPayments();
    if (summary.needsReview > 0) {
      console.error(`ArifPay sweep flagged ${summary.needsReview} payment(s) for review.`);
    }
    return NextResponse.json({ success: summary.errors === 0, ...summary });
  } catch (error) {
    console.error("ArifPay reconciliation sweep failed:", error);
    return NextResponse.json(
      { success: false, error: "ArifPay reconciliation sweep failed." },
      { status: 500 },
    );
  }
}
