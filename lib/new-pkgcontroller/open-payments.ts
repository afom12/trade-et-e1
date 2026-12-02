import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { cancelChapaTransaction, isUnknownChapaReference, verifyChapaTransaction } from "@/lib/payments/chapa/client";
import { recordAuditEvent } from "./audit";
import { HttpError } from "./errors";
import { closeAbandonedCheckout } from "./stripe-checkout";

/**
 * One payable checkout per company and marketplace, across every payment
 * method. Each "pay" entry point calls `settleOpenPayments` inside the company
 * lock before taking money:
 *
 * - the same package on the same gateway resumes the open checkout;
 * - anything else closes the open checkout first (Stripe session expired,
 *   Chapa transaction cancelled), and refuses if it cannot be closed;
 * - a pending bank-transfer request is never closed automatically (the buyer
 *   may already have wired money); the buyer withdraws it first.
 */

type Tx = Prisma.TransactionClient;
export type Gateway = "CHAPA" | "ARIFPAY" | "STRIPE" | "MANUAL";

/** Chapa checkouts still being created by another request block for this long. */
const IN_FLIGHT_MS = 60_000;
/** A checkout this recent may be mid-payment, so a cancel Chapa refuses is honoured. */
const MID_PAYMENT_MS = 10 * 60_000;

/**
 * Closes an open Chapa checkout so a new payment can start. Chapa refuses to
 * cancel some checkouts (for example one the payer already cancelled on
 * Chapa's page, which verify still reports as pending). Then, unless it is
 * recent enough to be mid-payment, it is closed here once Chapa confirms it is
 * unpaid. A payment that still arrives later is settled by the late-payment
 * sweep, and a duplicate goes to review for a refund, so no money is lost.
 * `payerLeft` (the payer came back from Chapa's page) skips the mid-payment
 * wait, so a checkout they just cancelled is never resumed.
 * Returns false when it must stay open.
 */
export async function closeOpenChapaCheckout(
  tx: Tx,
  intent: { id: string; reference: string; createdAt: Date },
  reason: string,
  now = new Date(),
  options: { payerLeft?: boolean } = {},
): Promise<boolean> {
  const cancelled = await cancelChapaTransaction(intent.reference).catch(() => false);
  if (!cancelled) {
    if (!options.payerLeft && now.getTime() - intent.createdAt.getTime() < MID_PAYMENT_MS) return false;
    const paid = await verifyChapaTransaction(intent.reference).then(
      verified => verified.data?.status?.toLowerCase() === "success",
      error => (isUnknownChapaReference(error) ? false : null),
    );
    if (paid !== false) return false; // Paid, or Chapa could not confirm it is unpaid.
  }
  await tx.chapaPaymentIntent.updateMany({
    where: { id: intent.id, status: { in: ["CREATED", "PENDING"] } },
    data: {
      status: "CANCELLED",
      providerCancelledAt: cancelled ? now : null,
      failureReason: cancelled ? reason : `${reason} Chapa kept the link open; a late payment still settles.`,
    },
  });
  return true;
}

export class OpenPaymentError extends HttpError {
  constructor(readonly code: "PAYMENT_IN_PROGRESS" | "BANK_TRANSFER_PENDING" | "PAYMENT_RECEIVED", message: string) {
    super(409, message);
  }
}

export type OpenPayment =
  | {
      gateway: "CHAPA";
      id: string;
      reference: string;
      planIds: string[];
      planNames: string[];
      marketplaces: string[];
      amount: string;
      currency: string;
      checkoutUrl: string | null;
      createdAt: Date;
    }
  | {
      gateway: "ARIFPAY";
      id: string;
      reference: string;
      planIds: string[];
      planNames: string[];
      marketplaces: string[];
      amount: string;
      currency: string;
      checkoutUrl: string | null;
      createdAt: Date;
    }
  | {
      gateway: "STRIPE";
      id: string;
      reference: string;
      planIds: string[];
      planNames: string[];
      marketplaces: string[];
      amount: string;
      currency: string;
      subscriptionIds: string[];
      createdAt: Date;
    }
  | {
      gateway: "MANUAL";
      id: string;
      reference: string;
      planIds: string[];
      planNames: string[];
      marketplaces: string[];
      amount: string;
      currency: string;
      createdAt: Date;
    };

/**
 * Unpaid checkouts and bank-transfer requests for the company, optionally only
 * those touching `marketplaces`.
 */
export async function listOpenPayments(db: Tx | typeof prisma, companyId: string, marketplaces?: string[]): Promise<OpenPayment[]> {
  const overlaps = (m: string[]) => !marketplaces || m.some(x => marketplaces.includes(x));
  // Several unit tests use deliberately small transaction doubles. Treat a
  // missing new delegate as an empty ledger while clients are being regenerated.
  const arifpayDelegate = (db as unknown as { arifpayPaymentIntent?: typeof prisma.arifpayPaymentIntent }).arifpayPaymentIntent;

  const [intents, arifpayIntents, pendingRows] = await Promise.all([
    db.chapaPaymentIntent.findMany({
      where: { companyId, purpose: "PACKAGE_PURCHASE", status: { in: ["CREATED", "PENDING"] }, newPkgPlanIds: { isEmpty: false } },
      orderBy: { createdAt: "asc" },
    }),
    arifpayDelegate ? arifpayDelegate.findMany({
      where: { companyId, purpose: "PACKAGE_PURCHASE", status: { in: ["CREATED", "PENDING"] }, newPkgPlanIds: { isEmpty: false } },
      orderBy: { createdAt: "asc" },
    }) : Promise.resolve([]),
    db.newPkgSubscription.findMany({
      where: { companyId, status: "PENDING", paymentReference: null, paymentMethod: { in: ["STRIPE", "MANUAL"] } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const planIds = [...new Set([...intents, ...arifpayIntents].flatMap(i => i.newPkgPlanIds))];
  const plans = planIds.length
    ? await db.newPkgPlan.findMany({ where: { id: { in: planIds } }, select: { id: true, name: true, marketplaces: true } })
    : [];
  const planById = new Map(plans.map(p => [p.id, p]));

  const open: OpenPayment[] = [];
  for (const intent of intents) {
    const intentPlans = intent.newPkgPlanIds.map(id => planById.get(id)).filter(Boolean) as typeof plans;
    const intentMarkets = [...new Set(intentPlans.flatMap(p => p.marketplaces))];
    if (!overlaps(intentMarkets)) continue;
    open.push({
      gateway: "CHAPA",
      id: intent.id,
      reference: intent.transactionReference,
      planIds: intent.newPkgPlanIds,
      planNames: intentPlans.map(p => p.name),
      marketplaces: intentMarkets,
      amount: intent.amount.toString(),
      currency: intent.currency,
      checkoutUrl: intent.checkoutUrl,
      createdAt: intent.createdAt,
    });
  }
  for (const intent of arifpayIntents) {
    const intentPlans = intent.newPkgPlanIds.map(id => planById.get(id)).filter(Boolean) as typeof plans;
    const intentMarkets = [...new Set(intentPlans.flatMap(p => p.marketplaces))];
    if (!overlaps(intentMarkets)) continue;
    open.push({
      gateway: "ARIFPAY",
      id: intent.id,
      reference: intent.nonce,
      planIds: intent.newPkgPlanIds,
      planNames: intentPlans.map(p => p.name),
      marketplaces: intentMarkets,
      amount: intent.amount.toString(),
      currency: intent.currency,
      checkoutUrl: intent.checkoutUrl,
      createdAt: intent.createdAt,
    });
  }

  const stripeSessions = new Map<string, typeof pendingRows>();
  for (const row of pendingRows) {
    if (!overlaps(row.marketplaces)) continue;
    if (row.paymentMethod === "MANUAL") {
      if (Number(row.price) === 0) continue; // Free requests carry no payment.
      open.push({
        gateway: "MANUAL",
        id: row.id,
        reference: row.id,
        planIds: [row.planId],
        planNames: [row.planName],
        marketplaces: row.marketplaces,
        amount: row.price.toString(),
        currency: row.currency,
        createdAt: row.createdAt,
      });
    } else {
      const key = row.checkoutSessionId ?? `pending:${row.id}`;
      stripeSessions.set(key, [...(stripeSessions.get(key) ?? []), row]);
    }
  }
  for (const [key, rows] of stripeSessions) {
    open.push({
      gateway: "STRIPE",
      id: key,
      reference: key,
      planIds: rows.map(r => r.planId),
      planNames: rows.map(r => r.planName),
      marketplaces: [...new Set(rows.flatMap(r => r.marketplaces))],
      amount: rows.reduce((sum, r) => sum + Number(r.price), 0).toFixed(2),
      currency: rows[0].currency,
      subscriptionIds: rows.map(r => r.id),
      createdAt: rows[0].createdAt,
    });
  }
  return open;
}

const samePlans = (a: string[], b: string[]) => [...a].sort().join(",") === [...b].sort().join(",");

/**
 * Makes sure no other payable checkout exists for these marketplaces before a
 * new one is opened. Returns a checkout to resume when the identical purchase is
 * already open on the same gateway. Must run inside the company lock.
 */
export async function settleOpenPayments(
  tx: Tx,
  input: { companyId: string; marketplaces: string[]; planIds: string[]; gateway: Gateway; amount?: string; actorId: string },
): Promise<{ resumeChapa?: { checkoutUrl: string; transactionReference: string }; resumeStripeSessionId?: string } > {
  const open = await listOpenPayments(tx, input.companyId, input.marketplaces);
  const result: { resumeChapa?: { checkoutUrl: string; transactionReference: string }; resumeStripeSessionId?: string } = {};

  for (const payment of open) {
    const identical = samePlans(payment.planIds, input.planIds) && payment.gateway === input.gateway;

    if (payment.gateway === "MANUAL") {
      if (identical) continue; // The bank-transfer intake handles its own re-issue.
      throw new OpenPaymentError(
        "BANK_TRANSFER_PENDING",
        `You have a pending bank-transfer request for ${payment.planNames.join(", ")}. Withdraw it on your Packages page before paying another way.`,
      );
    }

    if (payment.gateway === "CHAPA") {
      if (!payment.checkoutUrl) {
        if (Date.now() - payment.createdAt.getTime() < IN_FLIGHT_MS) {
          throw new OpenPaymentError("PAYMENT_IN_PROGRESS", "A Chapa checkout is already being started. Please wait a moment.");
        }
        await tx.chapaPaymentIntent.updateMany({
          where: { id: payment.id, status: "CREATED", checkoutUrl: null },
          data: { status: "FAILED", failureReason: "Checkout was never opened at Chapa." },
        });
        continue;
      }
      // Never reuse an open Chapa link: one the payer cancelled stays "pending"
      // at Chapa but shows "cancelled by the user". The payer is on our page,
      // not on Chapa's, so close it (unless Chapa reports it paid) and start fresh.
      if (!(await closeOpenChapaCheckout(tx, payment, "Replaced by a new checkout.", new Date(), { payerLeft: true }))) {
        throw new OpenPaymentError(
          "PAYMENT_IN_PROGRESS",
          `A Chapa payment for ${payment.planNames.join(", ")} is still open. Finish it, or try again in a few minutes.`,
        );
      }
      continue;
    }

    if (payment.gateway === "ARIFPAY") {
      throw new OpenPaymentError(
        "PAYMENT_IN_PROGRESS",
        `An ArifPay payment for ${payment.planNames.join(", ")} is still open. Finish it or wait for it to expire before starting another payment.`,
      );
    }

    // Stripe card checkout.
    const sessionId = payment.id.startsWith("pending:") ? null : payment.id;
    if (!sessionId) {
      if (Date.now() - payment.createdAt.getTime() < 2 * 60_000) {
        throw new OpenPaymentError("PAYMENT_IN_PROGRESS", "A card checkout is already being started. Please wait a moment.");
      }
      await closeAbandonedCheckout(tx, null, "Card checkout could not be started.", input.actorId, payment.subscriptionIds);
      continue;
    }
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.status === "complete") {
      throw new OpenPaymentError("PAYMENT_RECEIVED", "Your card payment was received and is being activated.");
    }
    if (identical && session.status === "open") {
      result.resumeStripeSessionId = sessionId;
      continue;
    }
    if (session.status === "open") await getStripe().checkout.sessions.expire(sessionId);
    await closeAbandonedCheckout(tx, sessionId, "Replaced by a new checkout.", input.actorId);
  }
  return result;
}

/**
 * Buyer-initiated cancel of one open payment (from the Packages page). Card and
 * Chapa checkouts are closed at the provider; a bank-transfer request is
 * withdrawn. Refuses anything already paid.
 */
export async function cancelOpenPayment(
  tx: Tx,
  input: { companyId: string; gateway: Gateway; id: string; actorId: string },
) {
  if (input.gateway === "ARIFPAY") {
    const intent = await tx.arifpayPaymentIntent.findFirst({ where: { id: input.id, companyId: input.companyId } });
    if (!intent) throw new HttpError(404, "This payment is no longer open.");
    if (intent.status === "SUCCEEDED" || intent.status === "NEEDS_REVIEW") {
      throw new OpenPaymentError("PAYMENT_RECEIVED", "This ArifPay payment was already received and is being activated.");
    }
    if (intent.status !== "CREATED" && intent.status !== "PENDING") return;
    throw new OpenPaymentError(
      "PAYMENT_IN_PROGRESS",
      "ArifPay does not expose a verified sandbox cancellation operation. Finish the checkout or wait for it to expire; paid sessions will activate automatically.",
    );
  }

  if (input.gateway === "CHAPA") {
    const intent = await tx.chapaPaymentIntent.findFirst({ where: { id: input.id, companyId: input.companyId } });
    if (!intent) throw new HttpError(404, "This payment is no longer open.");
    if (intent.status === "SUCCEEDED" || intent.status === "NEEDS_REVIEW") {
      throw new OpenPaymentError("PAYMENT_RECEIVED", "This Chapa payment was already received and is being activated.");
    }
    // Already closed (for example by the re-check just before): nothing left to cancel.
    if (intent.status !== "CREATED" && intent.status !== "PENDING") return;
    if (!intent.checkoutUrl) {
      await tx.chapaPaymentIntent.update({
        where: { id: intent.id },
        data: { status: "CANCELLED", failureReason: "Cancelled by the buyer." },
      });
      return;
    }
    const closed = await closeOpenChapaCheckout(
      tx,
      { id: intent.id, reference: intent.transactionReference, createdAt: intent.createdAt },
      "Cancelled by the buyer.",
      new Date(),
      // The buyer is on our page asking to cancel, not paying on Chapa's.
      { payerLeft: true },
    );
    if (!closed) {
      throw new OpenPaymentError(
        "PAYMENT_IN_PROGRESS",
        "Chapa could not cancel this payment yet. If you just opened it, wait a few minutes and try again; if you already paid, it will activate shortly.",
      );
    }
    return;
  }

  if (input.gateway === "STRIPE") {
    // A card checkout whose Stripe session was never created is listed as `pending:<subscriptionId>`.
    if (input.id.startsWith("pending:")) {
      const row = await tx.newPkgSubscription.findFirst({
        where: { id: input.id.slice("pending:".length), companyId: input.companyId, status: "PENDING", paymentMethod: "STRIPE", paymentReference: null, checkoutSessionId: null },
      });
      if (!row) throw new HttpError(404, "This payment is no longer open.");
      await closeAbandonedCheckout(tx, null, "Cancelled by the buyer.", input.actorId, [row.id]);
      return;
    }
    const rows = await tx.newPkgSubscription.findMany({
      where: { companyId: input.companyId, checkoutSessionId: input.id, status: "PENDING", paymentMethod: "STRIPE", paymentReference: null },
    });
    if (!rows.length) throw new HttpError(404, "This payment is no longer open.");
    const session = await getStripe().checkout.sessions.retrieve(input.id);
    if (session.status === "complete") {
      throw new OpenPaymentError("PAYMENT_RECEIVED", "This card payment was already received and is being activated.");
    }
    if (session.status === "open") await getStripe().checkout.sessions.expire(input.id);
    await closeAbandonedCheckout(tx, input.id, "Cancelled by the buyer.", input.actorId);
    return;
  }

  const row = await tx.newPkgSubscription.findFirst({
    where: { id: input.id, companyId: input.companyId, status: "PENDING", paymentMethod: "MANUAL", paymentReference: null },
  });
  if (!row) throw new HttpError(404, "This request is no longer pending.");
  await tx.newPkgSubscription.update({
    where: { id: row.id },
    data: { status: "CANCELLED", reviewedBy: input.actorId, reviewNote: "Withdrawn by the buyer." },
  });
  await recordAuditEvent(tx, {
    subscriptionId: row.id,
    actorId: input.actorId,
    action: "WITHDRAW",
    eventType: "SUBSCRIPTION_WITHDRAWN",
    previousStatus: "PENDING",
    newStatus: "CANCELLED",
    note: "Withdrawn by the buyer before payment was confirmed.",
  });
}
