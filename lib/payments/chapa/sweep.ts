import prisma from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/send";
import { sellerOnboardingPaymentReminderEmail } from "@/lib/email/templates";
import { cancelChapaTransaction } from "./client";
import { chapaPaymentAlert, reconcileChapaPackagePayment } from "./package-payments";
import { onboardingResumePath } from "./seller-onboarding";

/** Gives the webhook and return-page poll the first chance to settle. */
const SETTLE_GRACE_MS = 2 * 60_000;
/** Minimum gap between verifications of the same payment. */
const RECHECK_INTERVAL_MS = 5 * 60_000;
/** Hosted checkouts with no settled outcome after this are expired. */
export const CHAPA_EXPIRY_MS = 24 * 60 * 60_000;
/**
 * Expired or cancelled checkouts Chapa would not cancel stay payable; keep re-verifying them
 * for Chapa's own 72-hour webhook retry window so a late payment still settles.
 */
const LATE_PAYMENT_WINDOW_MS = 72 * 60 * 60_000;
/** Paid onboarding payments not turned into a workspace after this get a reminder. */
export const UNCLAIMED_REMINDER_MS = 24 * 60 * 60_000;
const BATCH_SIZE = 25;

export type ChapaSweepSummary = {
  checked: number;
  settled: number;
  closed: number;
  expired: number;
  needsReview: number;
  unclaimedReminders: number;
  errors: number;
};

/**
 * Re-verifies unsettled Chapa payments so a missed webhook never leaves a paid
 * customer without access, cancels and expires abandoned checkouts, and chases
 * paid onboarding payments that never became a seller workspace. Safe to run
 * concurrently with webhooks and with itself: every settlement goes through the
 * locked reconciliation path.
 */
export async function sweepChapaPayments(now = new Date()): Promise<ChapaSweepSummary> {
  const expiryCutoff = new Date(now.getTime() - CHAPA_EXPIRY_MS);
  const summary: ChapaSweepSummary = {
    checked: 0, settled: 0, closed: 0, expired: 0, needsReview: 0, unclaimedReminders: 0, errors: 0,
  };

  // Checkouts that never reached Chapa cannot be paid; expire them without a call.
  const abandoned = await prisma.chapaPaymentIntent.updateMany({
    where: { status: "CREATED", checkoutUrl: null, createdAt: { lt: expiryCutoff } },
    data: { status: "EXPIRED", failureReason: "Checkout was never opened at Chapa." },
  });
  summary.expired += abandoned.count;

  const recheckBefore = new Date(now.getTime() - RECHECK_INTERVAL_MS);
  const due = await prisma.chapaPaymentIntent.findMany({
    where: {
      checkoutUrl: { not: null },
      AND: [
        {
          OR: [
            { status: { in: ["CREATED", "PENDING"] }, createdAt: { lt: new Date(now.getTime() - SETTLE_GRACE_MS) } },
            {
              // Closed here although Chapa kept the link open: a late payment still settles.
              status: { in: ["EXPIRED", "CANCELLED"] },
              providerCancelledAt: null,
              createdAt: { gt: new Date(now.getTime() - LATE_PAYMENT_WINDOW_MS) },
            },
          ],
        },
        { OR: [{ verifiedAt: null }, { verifiedAt: { lt: recheckBefore } }] },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: BATCH_SIZE,
    select: { id: true, transactionReference: true, createdAt: true, status: true },
  });

  for (const candidate of due) {
    summary.checked++;
    try {
      const result = await reconcileChapaPackagePayment(candidate.transactionReference);
      if (result.status === "SUCCEEDED") summary.settled++;
      else if (result.status === "NEEDS_REVIEW") summary.needsReview++;
      else if (result.status === "FAILED" || result.status === "CANCELLED") summary.closed++;
      else if (candidate.createdAt < expiryCutoff && await expire(candidate.id, candidate.transactionReference, now)) {
        summary.expired++;
      }
    } catch (error) {
      summary.errors++;
      console.error(`Chapa sweep could not reconcile ${candidate.transactionReference}:`, error);
    }
  }

  summary.unclaimedReminders = await remindUnclaimedOnboardingPayments(now, summary);
  return summary;
}

/**
 * Cancels the hosted checkout at Chapa so its link stops taking money, then
 * expires it locally. If Chapa will not cancel, the intent is still expired but
 * stays in the late-payment re-verification window.
 */
async function expire(intentId: string, transactionReference: string, now: Date) {
  const cancelled = await cancelChapaTransaction(transactionReference).catch(error => {
    console.warn(`Chapa could not cancel ${transactionReference}:`, error);
    return false;
  });
  const { count } = await prisma.chapaPaymentIntent.updateMany({
    where: { id: intentId, status: { in: ["CREATED", "PENDING"] } },
    data: {
      status: "EXPIRED",
      failureReason: "No payment was received within 24 hours.",
      ...(cancelled ? { providerCancelledAt: now } : {}),
    },
  });
  return count === 1;
}

/**
 * Someone paid during seller onboarding but never finished the business form,
 * so they hold no package. Email them a link back, alert admins, once each.
 */
async function remindUnclaimedOnboardingPayments(now: Date, summary: ChapaSweepSummary) {
  const unclaimed = await prisma.chapaPaymentIntent.findMany({
    where: {
      purpose: "SELLER_ONBOARDING",
      status: "SUCCEEDED",
      claimedAt: null,
      claimReminderSentAt: null,
      resolvedAt: null,
      paidAt: { lt: new Date(now.getTime() - UNCLAIMED_REMINDER_MS) },
    },
    orderBy: { paidAt: "asc" },
    take: BATCH_SIZE,
    select: {
      id: true,
      transactionReference: true,
      amount: true,
      currency: true,
      onboardingDestination: true,
      user: { select: { email: true, name: true } },
    },
  });

  let reminded = 0;
  for (const intent of unclaimed) {
    try {
      // Claim the reminder first so concurrent sweeps never send it twice.
      const { count } = await prisma.chapaPaymentIntent.updateMany({
        where: { id: intent.id, claimReminderSentAt: null, claimedAt: null },
        data: { claimReminderSentAt: now },
      });
      if (count !== 1) continue;
      if (intent.user?.email && intent.onboardingDestination) {
        const email = sellerOnboardingPaymentReminderEmail({
          userName: intent.user.name,
          amountLabel: `${Number(intent.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })} ${intent.currency}`,
          resumePath: onboardingResumePath(intent.onboardingDestination, intent.transactionReference),
        });
        sendTransactionalEmail({ kind: "chapa.onboarding-unclaimed", to: intent.user.email, ...email });
      }
      await chapaPaymentAlert(
        intent,
        "unclaimed",
        `${intent.user?.name ?? "A seller"} paid ${intent.amount.toString()} ${intent.currency} during onboarding but has not created a workspace.`,
      );
      reminded++;
    } catch (error) {
      summary.errors++;
      console.error(`Chapa sweep could not remind ${intent.transactionReference}:`, error);
    }
  }
  return reminded;
}
