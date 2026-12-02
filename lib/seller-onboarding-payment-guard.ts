import type Stripe from "stripe";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { OpenPaymentError, closeOpenChapaCheckout } from "@/lib/new-pkgcontroller/open-payments";
import { createAdminNotifications } from "@/features/notifications/server/notify";

/**
 * No double payment during "Become a seller". Before a company exists, the
 * one-open-payment rule is keyed to the person:
 *
 * - a successful payment not yet used to create a workspace blocks any new
 *   payment (the buyer finishes their business details instead);
 * - the identical purchase on the same gateway resumes its open checkout;
 * - any other open onboarding checkout (Chapa or card) is closed first.
 *
 * Callers hold the `seller-onboarding:user:<id>` lock, the same lock company
 * creation uses to claim a payment.
 */

type Tx = Prisma.TransactionClient;
const ONBOARDING_FLOW = "SELLER_ONBOARDING_PURCHASE";

const samePlans = (a: string[], b: string[]) => [...a].sort().join(",") === [...b].sort().join(",");
const planIdsOf = (session: Stripe.Checkout.Session) => (session.metadata?.planIds ?? "").split(",").filter(Boolean);

/**
 * This user's card onboarding sessions with the given status. Paid ones are
 * found by the customer's email; open ones among the most recent sessions
 * (open sessions expire after 24 hours, so recent is enough).
 */
async function onboardingSessions(userId: string, status: "open" | "complete", email?: string) {
  try {
    const list = await getStripe().checkout.sessions.list(
      status === "complete" && email ? { customer_details: { email }, limit: 100 } : { limit: 100 },
    );
    return list.data.filter(s => s.status === status && s.metadata?.flow === ONBOARDING_FLOW && s.metadata?.userId === userId);
  } catch (error) {
    // Stripe not configured in this environment: no card sessions to consider.
    console.warn("[onboarding-guard] Stripe sessions could not be listed:", error instanceof Error ? error.message : error);
    return [];
  }
}

/** Successful onboarding payments that no workspace has used yet. */
export async function unusedOnboardingPayments(db: Tx | typeof prisma, userId: string, email: string) {
  const arifpayDelegate = (db as unknown as { arifpayPaymentIntent?: typeof prisma.arifpayPaymentIntent }).arifpayPaymentIntent;
  const [chapa, arifpay, stripePaid] = await Promise.all([
    db.chapaPaymentIntent.findMany({
      where: { userId, purpose: "SELLER_ONBOARDING", status: "SUCCEEDED", claimedAt: null, resolvedAt: null },
      select: { id: true, transactionReference: true, amount: true, currency: true, onboardingDestination: true },
    }),
    arifpayDelegate ? arifpayDelegate.findMany({
      where: { userId, purpose: "SELLER_ONBOARDING", status: "SUCCEEDED", claimedAt: null, resolvedAt: null },
      select: { id: true, nonce: true, amount: true, currency: true, onboardingDestination: true },
    }) : Promise.resolve([]),
    onboardingSessions(userId, "complete", email),
  ]);
  const paidSessions = stripePaid.filter(s => s.payment_status === "paid");
  const claimed = paidSessions.length
    ? await db.newPkgSubscription.findMany({
        where: { checkoutSessionId: { in: paidSessions.map(s => s.id) } },
        select: { checkoutSessionId: true },
      })
    : [];
  const claimedIds = new Set(claimed.map(row => row.checkoutSessionId));
  return {
    chapa,
    arifpay,
    stripe: paidSessions.filter(s => !claimedIds.has(s.id)),
  };
}

/** Refuses a new onboarding payment while an earlier one is paid but unused. */
export async function assertNoUnusedOnboardingPayment(db: Tx | typeof prisma, userId: string, email: string) {
  const unused = await unusedOnboardingPayments(db, userId, email);
  if (unused.chapa.length || unused.arifpay.length || unused.stripe.length) {
    throw new OpenPaymentError(
      "PAYMENT_RECEIVED",
      "You have already paid for your seller packages. Finish your business details to activate them; you won't be charged again.",
    );
  }
}

/**
 * Closes open onboarding checkouts other than the identical one on `gateway`,
 * and returns that identical one so the caller can resume it.
 */
export async function settleOpenOnboardingPayments(
  tx: Tx,
  input: { userId: string; planIds: string[]; gateway: "CHAPA" | "ARIFPAY" | "STRIPE"; amountEtb?: string },
): Promise<{ resumeChapa?: { checkoutUrl: string; transactionReference: string }; resumeArifpay?: { checkoutUrl: string; nonce: string; sessionId: string | null }; resumeStripe?: Stripe.Checkout.Session }> {
  const result: { resumeChapa?: { checkoutUrl: string; transactionReference: string }; resumeArifpay?: { checkoutUrl: string; nonce: string; sessionId: string | null }; resumeStripe?: Stripe.Checkout.Session } = {};

  const arifpayDelegate = (tx as unknown as { arifpayPaymentIntent?: typeof prisma.arifpayPaymentIntent }).arifpayPaymentIntent;
  const arifpayIntents = arifpayDelegate ? await arifpayDelegate.findMany({
    where: { userId: input.userId, purpose: "SELLER_ONBOARDING", status: { in: ["CREATED", "PENDING"] } },
  }) : [];
  for (const intent of arifpayIntents) {
    if (!intent.checkoutUrl) {
      if (Date.now() - intent.createdAt.getTime() < 60_000) {
        throw new OpenPaymentError("PAYMENT_IN_PROGRESS", "An ArifPay checkout is already being started. Please wait a moment.");
      }
      await arifpayDelegate!.updateMany({
        where: { id: intent.id, status: "CREATED", checkoutUrl: null },
        data: { status: "FAILED", failureReason: "Checkout was never opened at ArifPay." },
      });
      continue;
    }
    if (input.gateway === "ARIFPAY" && samePlans(intent.newPkgPlanIds, input.planIds) && !result.resumeArifpay) {
      result.resumeArifpay = { checkoutUrl: intent.checkoutUrl, nonce: intent.nonce, sessionId: intent.sessionId };
      continue;
    }
    throw new OpenPaymentError(
      "PAYMENT_IN_PROGRESS",
      "An earlier ArifPay payment for your seller packages is still open. Finish it or wait for it to expire before choosing another payment method.",
    );
  }

  const intents = await tx.chapaPaymentIntent.findMany({
    where: { userId: input.userId, purpose: "SELLER_ONBOARDING", status: { in: ["CREATED", "PENDING"] } },
  });
  for (const intent of intents) {
    if (!intent.checkoutUrl) {
      if (Date.now() - intent.createdAt.getTime() < 60_000) {
        throw new OpenPaymentError("PAYMENT_IN_PROGRESS", "A Chapa checkout is already being started. Please wait a moment.");
      }
      await tx.chapaPaymentIntent.updateMany({
        where: { id: intent.id, status: "CREATED", checkoutUrl: null },
        data: { status: "FAILED", failureReason: "Checkout was never opened at Chapa." },
      });
      continue;
    }
    // Never reuse an open Chapa link (a cancelled one shows "cancelled by the
    // user"): close it unless Chapa reports it paid, then start a fresh one.
    const closed = await closeOpenChapaCheckout(
      tx,
      { id: intent.id, reference: intent.transactionReference, createdAt: intent.createdAt },
      "Replaced by a new checkout.",
      new Date(),
      { payerLeft: true },
    );
    if (!closed) {
      throw new OpenPaymentError(
        "PAYMENT_IN_PROGRESS",
        "An earlier Chapa payment for your seller packages is still open. Finish it, or try again in a few minutes.",
      );
    }
  }

  for (const session of await onboardingSessions(input.userId, "open")) {
    if (input.gateway === "STRIPE" && samePlans(planIdsOf(session), input.planIds) && !result.resumeStripe) {
      result.resumeStripe = session;
      continue;
    }
    await getStripe().checkout.sessions.expire(session.id);
  }
  return result;
}

/**
 * After a workspace is created from one payment, any other successful
 * onboarding payment by the same person is a duplicate: alert admins to refund.
 * Best effort; never fails company creation.
 */
export async function alertDuplicateOnboardingPayments(userId: string, userName: string, email: string) {
  try {
    const unused = await unusedOnboardingPayments(prisma, userId, email);
    const references = [
      ...unused.chapa.map(intent => `Chapa ${intent.transactionReference} (${intent.amount.toString()} ${intent.currency})`),
      ...unused.arifpay.map(intent => `ArifPay ${intent.nonce} (${intent.amount.toString()} ${intent.currency})`),
      ...unused.stripe.map(session => `card ${session.id} (${((session.amount_total ?? 0) / 100).toFixed(2)} ${(session.currency ?? "").toUpperCase()})`),
    ];
    if (!references.length) return;
    await createAdminNotifications(prisma, [{
      eventKey: `onboarding-duplicate:${userId}:${references.join("|").slice(0, 120)}`,
      type: "PAYMENT_ALERT",
      title: "Possible duplicate seller onboarding payment",
      body: `${userName} created their workspace, but also has unused payment(s): ${references.join("; ")}. Refund if not intended.`.slice(0, 500),
      link: "/dashboard/payments?status=UNCLAIMED",
    }]);
  } catch (error) {
    console.error("[onboarding-guard] duplicate check failed:", error);
  }
}
