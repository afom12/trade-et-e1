import { NextResponse } from "next/server";
import { sweepChapaPayments } from "@/lib/payments/chapa";
import { isCronRequestAuthorized } from "@/lib/subscription-reminders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isCronRequestAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await sweepChapaPayments();
    if (summary.needsReview > 0) {
      console.error(`Chapa sweep flagged ${summary.needsReview} payment(s) for review.`);
    }
    return NextResponse.json({ success: summary.errors === 0, ...summary });
  } catch (error) {
    console.error("Chapa reconciliation sweep failed:", error);
    return NextResponse.json({ success: false, error: "Chapa reconciliation sweep failed." }, { status: 500 });
  }
}
