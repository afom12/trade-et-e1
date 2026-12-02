import prisma from "@/lib/prisma";
import { reconcileArifpayPackagePayment } from "./package-payments";

const SETTLE_GRACE_MS = 2 * 60_000;
const RECHECK_INTERVAL_MS = 5 * 60_000;
export const ARIFPAY_EXPIRY_MS = 24 * 60 * 60_000;
const BATCH_SIZE = 25;

export type ArifpaySweepSummary = {
  checked: number;
  settled: number;
  closed: number;
  expired: number;
  needsReview: number;
  errors: number;
};

export async function sweepArifpayPayments(now = new Date()): Promise<ArifpaySweepSummary> {
  const summary: ArifpaySweepSummary = {
    checked: 0,
    settled: 0,
    closed: 0,
    expired: 0,
    needsReview: 0,
    errors: 0,
  };

  const pending = await prisma.arifpayPaymentIntent.findMany({
    where: {
      status: { in: ["CREATED", "PENDING", "EXPIRED"] },
      createdAt: { lt: new Date(now.getTime() - SETTLE_GRACE_MS) },
      OR: [
        { verifiedAt: null },
        { verifiedAt: { lt: new Date(now.getTime() - RECHECK_INTERVAL_MS) } },
      ],
    },
    take: BATCH_SIZE,
    orderBy: { createdAt: "asc" },
  });

  for (const intent of pending) {
    summary.checked++;
    try {
      const isPastExpiry = now.getTime() - intent.createdAt.getTime() > ARIFPAY_EXPIRY_MS;

      const updated = await reconcileArifpayPackagePayment(intent.nonce);
      if (updated.status === "SUCCEEDED") {
        summary.settled++;
      } else if (updated.status === "NEEDS_REVIEW") {
        summary.needsReview++;
      } else if (updated.status === "CANCELLED" || updated.status === "FAILED") {
        summary.closed++;
      } else if (isPastExpiry && (updated.status === "PENDING" || updated.status === "CREATED")) {
        await prisma.arifpayPaymentIntent.updateMany({
          where: { id: intent.id, status: { in: ["CREATED", "PENDING"] } },
          data: { status: "EXPIRED", failureReason: "Checkout session expired after 24 hours.", verifiedAt: now },
        });
        summary.expired++;
      }
    } catch (err) {
      summary.errors++;
      console.error(`[arifpay] Sweep failed for nonce ${intent.nonce}:`, err);
    }
  }

  return summary;
}
