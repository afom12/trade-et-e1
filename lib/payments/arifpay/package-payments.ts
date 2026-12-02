import { Prisma } from "@/app/generated/prisma/client";
import type { ArifpayPaymentIntent, ArifpayPaymentStatus } from "@/app/generated/prisma/client";
import { randomUUID } from "node:crypto";
import prisma from "@/lib/prisma";
import { activatePaidPackageSubscriptionWithTransaction } from "@/lib/package-subscription-activation";
import { activatePendingSubscription } from "@/lib/new-pkgcontroller/activation";
import { createAdminNotifications } from "@/features/notifications/server/notify";
import { fetchArifpaySession, isUnknownArifpayReference } from "./client";
import { interpretArifpayVerification, type ArifpayVerificationOutcome } from "./interpret";
import { ArifpayPaymentMismatchError } from "./matching";
import { expectedArifpayMode } from "./mode";
import { getArifpayConfig } from "./config";

export { ArifpayPaymentMismatchError, assertArifpayPaymentMatches } from "./matching";

const FINAL_STATUSES: ReadonlySet<ArifpayPaymentStatus> = new Set(["SUCCEEDED", "NEEDS_REVIEW", "REFUNDED"]);

export async function arifpayPaymentAlert(
  intent: ArifpayPaymentIntent,
  type: "review" | "unclaimed" | "refund",
  message: string,
) {
  try {
    await createAdminNotifications(prisma, [{
      eventKey: `arifpay:${type}:${intent.id}`,
      type: "PAYMENT_ALERT",
      title:
        type === "review"
          ? "ArifPay payment needs review"
          : type === "unclaimed"
            ? "Unclaimed ArifPay onboarding payment"
            : "ArifPay payment refunded",
      body: `${intent.nonce}: ${message}`,
      link: "/dashboard/payments",
    }]);
  } catch (err) {
    console.error("[arifpay] Alert notification failed:", err);
  }
}

export async function recordArifpayWebhookEvent(input: {
  paymentIntentId: string;
  eventKey: string;
  eventType: string;
  outcome: string;
  payload: Prisma.InputJsonValue;
}) {
  await prisma.arifpayPaymentEvent.upsert({
    where: { eventKey: input.eventKey },
    create: {
      paymentIntentId: input.paymentIntentId,
      eventKey: input.eventKey,
      eventType: input.eventType,
      outcome: input.outcome,
      payload: input.payload,
      processedAt: new Date(),
    },
    update: {
      outcome: input.outcome,
      payload: input.payload,
      processedAt: new Date(),
    },
  });
}

export async function fulfillArifpayPackagePayment(
  intent: ArifpayPaymentIntent,
  details: { providerReference: string; mode: string | null; fee: string | null },
): Promise<ArifpayPaymentIntent> {
  const now = new Date();

  // If already succeeded, return immediately
  if (intent.status === "SUCCEEDED") {
    return intent;
  }

  // Pre-company onboarding payments are claimed later upon company registration
  if (intent.purpose === "SELLER_ONBOARDING") {
    return prisma.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "SUCCEEDED",
        providerReference: details.providerReference,
        providerMode: details.mode,
        providerFee: details.fee ? new Prisma.Decimal(details.fee) : null,
        paidAt: now,
        verifiedAt: now,
      },
    });
  }

  // Company package purchase: activate in transaction
  return prisma.$transaction(async (tx) => {
    // New Package Manager plan purchase
    if (intent.newPkgPlanIds.length > 0 && intent.companyId) {
      const plan = await tx.newPkgPlan.findUniqueOrThrow({
        where: { id: intent.newPkgPlanIds[0] },
      });

      const purchaseFields = purchaseFieldsFromIntent(intent.purchaseQuote);
      const row = await tx.newPkgSubscription.findFirst({
        where: { companyId: intent.companyId, planId: plan.id, status: "PENDING", checkoutSessionId: intent.sessionId },
      }) ?? await tx.newPkgSubscription.create({
        data: {
          userId: intent.userId,
          companyId: intent.companyId,
          planId: plan.id,
          requestKey: randomUUID(),
          selectedMarketplaces: plan.marketplaces,
          planName: plan.name,
          marketplaces: plan.marketplaces,
          price: intent.amount,
          currency: "ETB",
          catalogPrice: plan.price,
          catalogCurrency: plan.currency,
          exchangeRate: plan.currency === "USD" && Number(plan.price) > 0 ? Number(intent.amount) / Number(plan.price) : null,
          termMonths: plan.termMonths,
          termDays: plan.termDays,
          maxListings: plan.maxListings,
          services: plan.services,
          paymentMethod: "ARIFPAY",
          checkoutSessionId: intent.sessionId,
          ...purchaseFields,
          events: { create: { actorId: intent.userId, action: "REQUEST", eventType: "CHECKOUT_STARTED", newStatus: "PENDING" } },
        },
      });
      await activatePendingSubscription(tx, row, {
        actorId: `user:${intent.userId}`,
        paidAmount: Number(row.price),
        paidAt: now,
        paymentReference: `arifpay:${details.providerReference}`,
        note: "Paid through ArifPay checkout.",
      }, now);
    } else if (intent.packageId && intent.companyId) {
      // Legacy package purchase
      await activatePaidPackageSubscriptionWithTransaction(tx, {
        userId: intent.userId,
        companyId: intent.companyId,
        packageId: intent.packageId,
        paymentReference: `arifpay:${details.providerReference}`,
      });
    }

    return tx.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "SUCCEEDED",
        providerReference: details.providerReference,
        providerMode: details.mode,
        providerFee: details.fee ? new Prisma.Decimal(details.fee) : null,
        paidAt: now,
        verifiedAt: now,
      },
    });
  });
}

export async function reconcileArifpayPackagePayment(nonce: string): Promise<ArifpayPaymentIntent> {
  const intent = await prisma.arifpayPaymentIntent.findUnique({
    where: { nonce },
  });

  if (!intent) {
    throw new ArifpayPaymentMismatchError(`Unknown ArifPay payment intent: ${nonce}`);
  }

  if (FINAL_STATUSES.has(intent.status) && intent.status !== "NEEDS_REVIEW") {
    return intent;
  }

  if (!intent.sessionId) {
    return intent;
  }

  const config = getArifpayConfig();
  const expectedMode = expectedArifpayMode(config.apiKey);

  let outcome: ArifpayVerificationOutcome;
  try {
    const sessionData = await fetchArifpaySession(intent.sessionId);
    outcome = interpretArifpayVerification(intent, sessionData, { expectedMode });
  } catch (err) {
    if (isUnknownArifpayReference(err)) {
      return intent;
    }
    throw err;
  }

  const now = new Date();

  if (outcome.kind === "paid") {
    try {
      return await fulfillArifpayPackagePayment(intent, {
        providerReference: outcome.providerReference,
        mode: outcome.mode,
        fee: outcome.fee,
      });
    } catch (fulfillErr) {
      console.error("[arifpay] Fulfillment failed, flagging for review:", fulfillErr);
      const updated = await prisma.arifpayPaymentIntent.update({
        where: { id: intent.id },
        data: {
          status: "NEEDS_REVIEW",
          failureReason: fulfillErr instanceof Error ? fulfillErr.message.slice(0, 500) : "Fulfillment error",
          verifiedAt: now,
          paidAt: now,
        },
      });
      await arifpayPaymentAlert(updated, "review", "Payment received but package activation failed.");
      return updated;
    }
  }

  if (outcome.kind === "failed") {
    return prisma.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "FAILED",
        failureReason: outcome.reason,
        verifiedAt: now,
      },
    });
  }

  if (outcome.kind === "cancelled") {
    return prisma.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "CANCELLED",
        failureReason: outcome.reason,
        verifiedAt: now,
      },
    });
  }

  if (outcome.kind === "refunded") {
    const updated = await prisma.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "REFUNDED",
        providerReference: outcome.providerReference,
        failureReason: outcome.reason,
        verifiedAt: now,
      },
    });
    await arifpayPaymentAlert(updated, "refund", outcome.reason);
    return updated;
  }

  // Still pending
  return prisma.arifpayPaymentIntent.update({
    where: { id: intent.id },
    data: { verifiedAt: now },
  });
}

export async function reconcileOpenArifpayPayments(companyId: string): Promise<void> {
  const pending = await prisma.arifpayPaymentIntent.findMany({
    where: { companyId, status: "PENDING" },
    select: { nonce: true },
  });

  for (const item of pending) {
    try {
      await reconcileArifpayPackagePayment(item.nonce);
    } catch (err) {
      console.error(`[arifpay] Could not reconcile open payment ${item.nonce}:`, err);
    }
  }
}

function purchaseFieldsFromIntent(stored: Prisma.JsonValue | null) {
  const quote = stored as {
    kind?: string;
    replaces?: string[];
    creditEtb?: number;
    startsAt?: string | null;
  } | null;
  if (!quote?.kind) return {};
  return {
    purchaseKind: quote.kind,
    replacesSubscriptionIds: quote.replaces ?? [],
    upgradeCredit: quote.creditEtb && quote.creditEtb > 0 ? quote.creditEtb : null,
    scheduledStartAt: quote.startsAt ? new Date(quote.startsAt) : null,
  };
}
