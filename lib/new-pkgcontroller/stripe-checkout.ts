import { createAdminNotifications } from "@/features/notifications/server/notify";
import { PACKAGE_MANAGER_REQUESTS_LINK } from "./request-notifications";
import type Stripe from "stripe";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { activatePendingSubscription } from "./activation";
import { recordAuditEvent } from "./audit";
import { HttpError } from "./errors";
import { withCompanyLock } from "./locking";
import { logger } from "./logger";
import { convertEtbToUsd } from "@/lib/currency-formatting";

/** Stripe metadata flow marker for package-manager purchases. */
export const NEW_PKG_CHECKOUT_FLOW = "NEW_PKG_PURCHASE";
/** Audit actor for state changes driven by verified Stripe webhooks. */
export const STRIPE_ACTOR = "system:stripe";

export function minorUnits(price: number | string | { toString(): string }) {
  return Math.round(Number(price.toString()) * 100);
}

/** Stripe charges USD regardless of the catalog currency. */
export function stripeChargeForPlan(
  plan: { price: number | string | { toString(): string }; currency: string },
  exchangeRate: number,
) {
  const catalogPrice = Number(plan.price.toString());
  const amount = plan.currency.toUpperCase() === "ETB"
    ? convertEtbToUsd(catalogPrice, exchangeRate)
    : catalogPrice;
  if (!Number.isFinite(amount) || amount <= 0) throw new HttpError(400, "Package price is invalid.");
  return { amount, currency: "USD" as const };
}

/**
 * Payment references are unique per subscription, so a session paying several
 * packages numbers them: stripe:<pi>, or stripe:<pi>:1..n for multi-package carts.
 */
export function stripePaymentReference(paymentIntentId: string, index: number, count: number) {
  return count === 1 ? `stripe:${paymentIntentId}` : `stripe:${paymentIntentId}:${index + 1}`;
}

/**
 * Handles `checkout.session.completed` for package-manager purchases: verifies
 * the payment with Stripe and activates every pending subscription it paid
 * for. Idempotent — Stripe may deliver the same event more than once.
 */
export async function fulfillNewPkgCheckout(session: Stripe.Checkout.Session) {
  const companyId = session.metadata?.companyId;
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : null;
  if (!companyId || !paymentIntentId) {
    return { status: 400, message: "Missing package checkout metadata" };
  }

  const payment = await getStripe().paymentIntents.retrieve(paymentIntentId);
  if (payment.status !== "succeeded") return { status: 200, message: "Payment not settled" };

  const now = new Date();
  try {
    await withCompanyLock(companyId, async tx => {
      await tx.$executeRaw`SELECT id FROM "new_pkg_subscriptions" WHERE "checkoutSessionId" = ${session.id} FOR UPDATE`;
      const rows = await tx.newPkgSubscription.findMany({
        where: { checkoutSessionId: session.id, companyId },
        orderBy: { id: "asc" },
      });
      if (rows.length === 0) throw new HttpError(409, "No subscriptions are linked to this checkout session.");

      const references = rows.map((_, i) => stripePaymentReference(payment.id, i, rows.length));
      if (rows.every((row, i) => row.status === "ACTIVE" && row.paymentReference === references[i])) {
        logger.idempotentReplay(STRIPE_ACTOR, rows[0].id, "APPROVE");
        return;
      }
      const notPending = rows.find(row => row.status !== "PENDING");
      if (notPending) {
        throw new HttpError(409, `Paid checkout found subscription ${notPending.id} in ${notPending.status} state.`);
      }
      const expected = rows.reduce((sum, row) => sum + minorUnits(row.price), 0);
      if (
        session.amount_total !== expected ||
        rows.some(row => session.currency?.toUpperCase() !== row.currency)
      ) {
        throw new HttpError(409, "Paid amount or currency does not match the package prices.");
      }

      for (const [i, row] of rows.entries()) {
        await activatePendingSubscription(
          tx,
          row,
          {
            actorId: STRIPE_ACTOR,
            paidAmount: Number(row.price),
            paidAt: now,
            paymentReference: references[i],
            note: "Paid by card via Stripe Checkout.",
          },
          now,
        );
      }
    });
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    // Money was taken but activation was blocked. Record the payment on the
    // pending requests so an admin can resolve them in Package Manager, and
    // acknowledge the webhook so Stripe does not retry an event that cannot succeed.
    logger.error("PACKAGE_STRIPE_ACTIVATION_BLOCKED", { checkoutSessionId: session.id, paymentIntentId, reason: error.message });
    await prisma.$transaction(async tx => {
      const rows = await tx.newPkgSubscription.findMany({
        where: { checkoutSessionId: session.id },
        orderBy: { id: "asc" },
      });
      for (const [i, row] of rows.entries()) {
        const paymentReference = stripePaymentReference(payment.id, i, rows.length);
        if (row.status === "PENDING" && !row.paymentReference) {
          await tx.newPkgSubscription.update({
            where: { id: row.id },
            data: { paymentReference, paidAt: now, paidAmount: row.price },
          });
        }
        await recordAuditEvent(tx, {
          subscriptionId: row.id,
          actorId: STRIPE_ACTOR,
          action: "PAYMENT_RECEIVED",
          eventType: "STRIPE_PAYMENT_NEEDS_REVIEW",
          previousStatus: row.status,
          newStatus: row.status,
          note: `Card payment ${paymentReference} received but not activated: ${error.message} Admin review required.`,
        });
      }
    });
    await createAdminNotifications(prisma, [{
      eventKey: `stripe-review:${session.id}`,
      type: "PAYMENT_ALERT",
      title: "Card payment needs review",
      body: `${error.message}`.slice(0, 500),
      link: PACKAGE_MANAGER_REQUESTS_LINK,
    }]).catch(alertError => logger.error("PACKAGE_STRIPE_ALERT_FAILED", { message: String(alertError) }));
    return { status: 200, message: "Payment recorded for admin review" };
  }

  return { status: 200, message: "Activated" };
}

/**
 * Webhook fallback: activates the company's card checkouts that Stripe reports
 * as paid but whose `checkout.session.completed` event never arrived (e.g. no
 * webhook forwarding on localhost, or a delivery outage). Each session is
 * re-read from Stripe and fulfilled through the same idempotent path as the
 * webhook. Never throws — callers are page loads and status polls.
 */
export async function reconcileNewPkgCheckouts(companyId: string) {
  try {
    const pending = await prisma.newPkgSubscription.findMany({
      where: {
        companyId,
        status: "PENDING",
        paymentMethod: "STRIPE",
        paymentReference: null,
        checkoutSessionId: { not: null },
      },
      select: { checkoutSessionId: true },
      distinct: ["checkoutSessionId"],
      take: 5,
    });
    for (const { checkoutSessionId } of pending) {
      const session = await getStripe().checkout.sessions.retrieve(checkoutSessionId!);
      if (
        session.status === "complete" &&
        session.payment_status === "paid" &&
        session.metadata?.flow === NEW_PKG_CHECKOUT_FLOW &&
        session.metadata.companyId === companyId
      ) {
        await fulfillNewPkgCheckout(session);
      }
    }
  } catch (error) {
    logger.error("PACKAGE_STRIPE_RECONCILE_FAILED", {
      companyId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Handles `checkout.session.expired`: closes the abandoned pending requests so
 * they no longer block new purchases for the same marketplaces.
 */
export async function expireNewPkgCheckout(session: Stripe.Checkout.Session) {
  const companyId = session.metadata?.companyId;
  if (!companyId) return;
  await withCompanyLock(companyId, async tx => {
    await closeAbandonedCheckout(tx, session.id, "Card checkout expired before payment.");
  });
}

/**
 * Rejects the still-pending, unpaid Stripe subscriptions tied to one checkout
 * session (or to `subscriptionIds` when the session was never created).
 */
export async function closeAbandonedCheckout(
  tx: Prisma.TransactionClient,
  checkoutSessionId: string | null,
  note: string,
  actorId = STRIPE_ACTOR,
  subscriptionIds?: string[],
) {
  const rows = await tx.newPkgSubscription.findMany({
    where: {
      status: "PENDING",
      paymentMethod: "STRIPE",
      paymentReference: null,
      ...(checkoutSessionId ? { checkoutSessionId } : { id: { in: subscriptionIds ?? [] } }),
    },
  });
  for (const row of rows) {
    await tx.newPkgSubscription.update({
      where: { id: row.id },
      data: { status: "REJECTED", reviewedBy: actorId, reviewNote: note },
    });
    await recordAuditEvent(tx, {
      subscriptionId: row.id,
      actorId,
      action: "REJECT",
      eventType: "CHECKOUT_CLOSED",
      previousStatus: "PENDING",
      newStatus: "REJECTED",
      note,
    });
  }
  return rows.length;
}
