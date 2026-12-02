import { Prisma } from "@/app/generated/prisma/client";
import type { ChapaPaymentIntent, ChapaPaymentStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { randomUUID } from "node:crypto";
import { sendTransactionalEmail } from "@/lib/email/send";
import { packageAccessRemovedEmail } from "@/lib/email/templates";
import { activatePaidPackageSubscriptionWithTransaction } from "@/lib/package-subscription-activation";
import { activatePendingSubscription } from "@/lib/new-pkgcontroller/activation";
import { createAdminNotifications } from "@/features/notifications/server/notify";
import { isUnknownChapaReference, requiredChapaPaymentMode, verifyChapaTransaction } from "./client";
import { interpretChapaVerification, type ChapaVerificationOutcome } from "./interpret";
import { ChapaPaymentMismatchError } from "./matching";

export { ChapaPaymentMismatchError, assertChapaPaymentMatches } from "./matching";

/** Statuses automation never revisits; NEEDS_REVIEW is resolved by an operator. */
const FINAL_STATUSES: ReadonlySet<ChapaPaymentStatus> = new Set(["SUCCEEDED", "NEEDS_REVIEW", "REFUNDED"]);
/** A checkout just opened may briefly be unknown to Chapa's verify endpoint. */
const UNKNOWN_REFERENCE_GRACE_MS = 10 * 60_000;
export const UNKNOWN_REFERENCE_REASON =
  "Chapa cannot take payment for this checkout under the current API key (it was opened in the other mode, for example test mode). No payment can be received for it.";

const ALERT_TITLES = {
  review: "Chapa payment needs review",
  refund: "Chapa payment refunded",
  unclaimed: "Paid seller onboarding not completed",
} as const;
const ALERT_FILTERS = { review: "NEEDS_REVIEW", refund: "REFUNDED", unclaimed: "UNCLAIMED" } as const;

/** Admin alert for a payment that needs a person. Best-effort: never blocks settlement. */
export async function chapaPaymentAlert(
  intent: { id: string; transactionReference: string },
  kind: keyof typeof ALERT_TITLES,
  body: string,
) {
  await createAdminNotifications(prisma, [{
    eventKey: `chapa-${kind}:${intent.id}`,
    type: "PAYMENT_ALERT",
    title: `${ALERT_TITLES[kind]}: ${intent.transactionReference}`,
    body: body.slice(0, 500),
    link: `/dashboard/payments?status=${ALERT_FILTERS[kind]}`,
  }]).catch(error => console.error("[chapa] admin alert failed:", error));
}

/** Prisma failures worth retrying (connectivity, pool or transaction timeouts, conflicts). */
const TRANSIENT_PRISMA_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024", "P2028", "P2034"]);

function isTransientError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) return TRANSIENT_PRISMA_CODES.has(error.code);
  return (
    error instanceof Prisma.PrismaClientUnknownRequestError ||
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  );
}

/**
 * Single entry point for settling a Chapa payment. Webhooks, the callback, and
 * return-page polls all call this; the row lock makes concurrent calls settle
 * the payment exactly once.
 */
export async function reconcileChapaPackagePayment(transactionReference: string) {
  const intent = await prisma.chapaPaymentIntent.findUnique({
    where: { transactionReference },
  });
  if (!intent) throw new ChapaPaymentMismatchError("Unknown Chapa transaction reference.");
  if (FINAL_STATUSES.has(intent.status)) return intent;
  // No hosted checkout was issued, so Chapa has nothing to verify.
  if (!intent.checkoutUrl) return intent;

  let verified: Awaited<ReturnType<typeof verifyChapaTransaction>>;
  try {
    verified = await verifyChapaTransaction(transactionReference);
  } catch (error) {
    // Chapa has no record of this checkout under the current key, so it can
    // never be paid here. Close it instead of failing every check, which left
    // it open forever and blocked new payments for its marketplaces.
    if (isUnknownChapaReference(error) && Date.now() - intent.createdAt.getTime() > UNKNOWN_REFERENCE_GRACE_MS) {
      console.warn(`Chapa has no record of ${transactionReference}; closing it as failed.`);
      return recordUnsettledOutcome(intent.id, { kind: "failed", reason: UNKNOWN_REFERENCE_REASON }, new Date());
    }
    throw error;
  }
  const now = new Date();
  let outcome: ChapaVerificationOutcome;
  try {
    outcome = interpretChapaVerification(intent, verified, { expectedMode: requiredChapaPaymentMode() });
  } catch (error) {
    if (!(error instanceof ChapaPaymentMismatchError)) throw error;
    return flagForReview(intent.id, error.message, now);
  }
  if (outcome.kind === "refunded") {
    // Paid and refunded before we settled it: no access was ever granted.
    return applyChapaRefund(transactionReference, { actorId: "system:chapa", reason: outcome.reason, revokeAccess: true });
  }
  if (outcome.kind !== "paid") return recordUnsettledOutcome(intent.id, outcome, now);

  try {
    return await settlePaidIntent(intent.id, outcome, now);
  } catch (error) {
    if (isTransientError(error)) throw error;
    // Money was received but access could not be granted. Retrying will not
    // help, so hand it to an operator instead of failing every webhook retry.
    console.error(`Chapa payment ${transactionReference} needs review:`, error);
    const reason = error instanceof Error ? error.message : "Fulfillment failed.";
    return flagForReview(intent.id, `Paid, but activation failed: ${reason}`, now, outcome.providerReference);
  }
}

/**
 * Asks Chapa about the company's open package checkouts and settles any that
 * were paid. The webhook and the browser return can both be missed (closed
 * tab, unreachable callback URL), so pages and pay buttons call this before
 * showing an open payment or starting another one: a paid checkout is then
 * activated instead of offered again. Best effort: Chapa errors are logged and
 * the background sweep retries. Call outside any company lock.
 */
export async function reconcileOpenChapaPayments(companyId: string, options: { freshWithinMs?: number } = {}) {
  // Page loads pass a window so a payment just checked (by the webhook, the
  // return page or another tab) is not re-asked; pay/cancel actions check fresh.
  const freshWithinMs = options.freshWithinMs ?? 0;
  await reconcileOpenIntents({
    companyId,
    purpose: "PACKAGE_PURCHASE",
    ...(freshWithinMs > 0
      ? { OR: [{ verifiedAt: null }, { verifiedAt: { lt: new Date(Date.now() - freshWithinMs) } }] }
      : {}),
  });
}

/**
 * Same for the person's open "become a seller" checkouts, before a new one is
 * started: a paid one is settled, and one Chapa no longer knows is closed
 * instead of being resumed. Call outside the onboarding lock.
 */
export async function reconcileOpenOnboardingChapaPayments(userId: string) {
  await reconcileOpenIntents({ userId, purpose: "SELLER_ONBOARDING" });
}

async function reconcileOpenIntents(where: Prisma.ChapaPaymentIntentWhereInput) {
  const open = await prisma.chapaPaymentIntent.findMany({
    where: { ...where, status: { in: ["CREATED", "PENDING"] }, checkoutUrl: { not: null } },
    select: { transactionReference: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  // Independent payments: ask Chapa about them in parallel.
  const results = await Promise.allSettled(open.map(({ transactionReference }) => reconcileChapaPackagePayment(transactionReference)));
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      const reason = result.reason instanceof Error ? result.reason.message : result.reason;
      console.warn(`Chapa payment ${open[i].transactionReference} could not be checked yet:`, reason);
    }
  });
}

async function settlePaidIntent(
  intentId: string,
  { providerReference, mode, fee }: Extract<ChapaVerificationOutcome, { kind: "paid" }>,
  now: Date,
) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "chapa_payment_intents" WHERE id = ${intentId} FOR UPDATE`;
    const locked = await tx.chapaPaymentIntent.findUniqueOrThrow({ where: { id: intentId } });
    if (FINAL_STATUSES.has(locked.status)) return locked;

    if (locked.purpose === "PACKAGE_PURCHASE") {
      await fulfillPackagePurchase(tx, locked, providerReference, now);
    }

    return tx.chapaPaymentIntent.update({
      where: { id: locked.id },
      data: {
        status: "SUCCEEDED",
        providerReference,
        providerMode: mode,
        providerFee: fee,
        verifiedAt: now,
        paidAt: now,
        failureReason: null,
      },
    });
  });
}

async function flagForReview(intentId: string, reason: string, now: Date, providerReference?: string) {
  const { count } = await prisma.chapaPaymentIntent.updateMany({
    where: { id: intentId, status: { notIn: [...FINAL_STATUSES] } },
    data: {
      status: "NEEDS_REVIEW",
      failureReason: reason.slice(0, 500),
      verifiedAt: now,
      ...(providerReference ? { providerReference, paidAt: now } : {}),
    },
  });
  const intent = await prisma.chapaPaymentIntent.findUniqueOrThrow({ where: { id: intentId } });
  if (count === 1) await chapaPaymentAlert(intent, "review", reason);
  return intent;
}

async function recordUnsettledOutcome(
  intentId: string,
  outcome: Extract<ChapaVerificationOutcome, { kind: "pending" | "failed" | "cancelled" }>,
  now: Date,
) {
  if (outcome.kind === "pending") {
    // Still unpaid. An expired checkout stays EXPIRED; only the check time moves.
    await prisma.chapaPaymentIntent.updateMany({
      where: { id: intentId, status: "EXPIRED" },
      data: { verifiedAt: now },
    });
  }
  const data = outcome.kind === "pending"
    ? { status: "PENDING" as const, failureReason: null }
    : { status: outcome.kind === "failed" ? "FAILED" as const : "CANCELLED" as const, failureReason: outcome.reason };
  // Never downgrade a payment that a concurrent request has just settled.
  await prisma.chapaPaymentIntent.updateMany({
    where: {
      id: intentId,
      status: { notIn: outcome.kind === "pending" ? [...FINAL_STATUSES, "EXPIRED"] : [...FINAL_STATUSES] },
    },
    data: { ...data, verifiedAt: now },
  });
  return prisma.chapaPaymentIntent.findUniqueOrThrow({ where: { id: intentId } });
}

async function fulfillPackagePurchase(
  tx: Prisma.TransactionClient,
  intent: ChapaPaymentIntent,
  providerReference: string,
  now: Date,
) {
  const planId = intent.newPkgPlanIds[0] || intent.packageId;
  if (!intent.companyId || !planId) {
    throw new ChapaPaymentMismatchError("Stored package payment is incomplete.");
  }
  const paymentReference = `chapa:${providerReference}`;

  const newPlan = await tx.newPkgPlan.findUnique({ where: { id: planId } });
  if (!newPlan) {
    if (intent.packageId) {
      await activatePaidPackageSubscriptionWithTransaction(tx, {
        userId: intent.userId,
        companyId: intent.companyId,
        packageId: intent.packageId,
        paymentReference,
      });
    }
    return;
  }

  // Only a row opened by this checkout may be settled by it. Unrelated pending
  // requests (bank transfer, card checkout) for the same plan stay untouched.
  const row = await tx.newPkgSubscription.findFirst({
    where: {
      companyId: intent.companyId,
      planId: newPlan.id,
      status: "PENDING",
      checkoutSessionId: intent.transactionReference,
    },
  }) ?? await tx.newPkgSubscription.create({
    data: {
      userId: intent.userId,
      companyId: intent.companyId,
      planId: newPlan.id,
      requestKey: randomUUID(),
      selectedMarketplaces: newPlan.marketplaces,
      planName: newPlan.name,
      marketplaces: newPlan.marketplaces,
      price: intent.amount,
      currency: "ETB",
      catalogPrice: newPlan.price,
      catalogCurrency: newPlan.currency,
      exchangeRate: newPlan.currency === "USD" && Number(newPlan.price) > 0
        ? Number(intent.amount) / Number(newPlan.price)
        : null,
      termMonths: newPlan.termMonths,
      termDays: newPlan.termDays,
      maxListings: newPlan.maxListings,
      services: newPlan.services,
      paymentMethod: "CHAPA",
      checkoutSessionId: intent.transactionReference,
      ...purchaseFieldsFromIntent(intent.purchaseQuote),
      events: { create: { actorId: intent.userId, action: "REQUEST", eventType: "CHECKOUT_STARTED", newStatus: "PENDING" } },
    },
  });

  // paidAmount is recorded in the plan's own currency so the payment ledger
  // and revenue reports stay consistent; the charged ETB amount lives on the intent.
  await activatePendingSubscription(tx, row, {
    actorId: `user:${intent.userId}`,
    paidAmount: Number(row.price),
    paidAt: now,
    paymentReference,
    note: "Paid through Chapa checkout.",
  }, now);
}

export async function recordChapaWebhookEvent(input: {
  transactionReference: string;
  eventKey: string;
  eventType: string;
  payload: Prisma.InputJsonValue;
}) {
  const intent = await prisma.chapaPaymentIntent.findUnique({
    where: { transactionReference: input.transactionReference },
    select: { id: true },
  });
  // Not ours (another integration on the account, a payout): nothing to record.
  if (!intent) return null;

  return prisma.chapaPaymentEvent.upsert({
    where: { eventKey: input.eventKey },
    create: {
      paymentIntentId: intent.id,
      eventKey: input.eventKey,
      eventType: input.eventType,
      outcome: "RECEIVED",
      payload: input.payload,
    },
    update: {},
  });
}

type RefundInput = {
  actorId: string;
  reason: string;
  /** False keeps the package active (for example a goodwill partial refund). */
  revokeAccess: boolean;
  refundReference?: string | null;
  refundAmount?: string | null;
};

type RevokedPackage = { userId: string; name: string };

/**
 * Records a refund or reversal and, unless told otherwise, revokes the package
 * access the payment granted. Idempotent: a payment already marked REFUNDED is
 * returned unchanged. Runs under the intent row lock, like settlement.
 */
export async function applyChapaRefund(transactionReference: string, input: RefundInput) {
  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    const found = await tx.chapaPaymentIntent.findUnique({ where: { transactionReference }, select: { id: true } });
    if (!found) throw new ChapaPaymentMismatchError("Unknown Chapa transaction reference.");
    await tx.$queryRaw`SELECT id FROM "chapa_payment_intents" WHERE id = ${found.id} FOR UPDATE`;
    const intent = await tx.chapaPaymentIntent.findUniqueOrThrow({ where: { id: found.id } });
    if (intent.status === "REFUNDED") return { intent, revoked: [] as RevokedPackage[], changed: false };

    const revoked = input.revokeAccess && intent.status === "SUCCEEDED"
      ? await revokeChapaAccess(tx, intent, input, now)
      : [];
    const updated = await tx.chapaPaymentIntent.update({
      where: { id: intent.id },
      data: {
        ...(input.revokeAccess ? { status: "REFUNDED" as const } : {}),
        refundedAt: now,
        refundReference: input.refundReference ?? intent.refundReference,
        refundAmount: input.refundAmount ?? intent.amount,
        failureReason: input.reason.slice(0, 500),
      },
    });
    return { intent: updated, revoked, changed: true };
  });

  if (result.changed) {
    const revokedNames = result.revoked.map(pkg => pkg.name).join(", ");
    await chapaPaymentAlert(
      result.intent,
      "refund",
      `${input.reason} ${revokedNames ? `Access revoked: ${revokedNames}.` : "No active package was linked."}`,
    );
  }
  for (const pkg of result.revoked) notifyAccessRemoved(pkg);
  return result.intent;
}

async function revokeChapaAccess(
  tx: Prisma.TransactionClient,
  intent: ChapaPaymentIntent,
  input: RefundInput,
  now: Date,
): Promise<RevokedPackage[]> {
  const note = `Chapa payment ${intent.transactionReference} refunded: ${input.reason}`.slice(0, 1000);
  const revoked: RevokedPackage[] = [];

  // Package Manager rows (dashboard purchases and onboarding claims) carry the tx_ref.
  const rows = await tx.newPkgSubscription.findMany({
    where: { checkoutSessionId: intent.transactionReference, status: { in: ["ACTIVE", "PENDING"] } },
  });
  for (const row of rows) {
    await tx.newPkgSubscription.update({
      where: { id: row.id },
      data: { status: "CANCELLED", endDate: now, reviewedBy: input.actorId, reviewNote: note },
    });
    await tx.newPkgEvent.create({
      data: {
        subscriptionId: row.id,
        actorId: input.actorId,
        action: "CANCEL",
        eventType: "SUBSCRIPTION_CANCELLED",
        previousStatus: row.status,
        newStatus: "CANCELLED",
        note,
        metadata: { reason: "CHAPA_REFUND", transactionReference: intent.transactionReference },
      },
    });
    revoked.push({ userId: row.userId, name: row.planName });
  }

  // Legacy seller packages are keyed by the Chapa payment reference.
  if (intent.providerReference) {
    const legacy = await tx.userSubscription.findMany({
      where: { paymentReference: `chapa:${intent.providerReference}`, status: { in: ["ACTIVE", "PENDING"] } },
      include: { package: { select: { name: true } } },
    });
    for (const row of legacy) {
      await tx.userSubscription.update({ where: { id: row.id }, data: { status: "CANCELLED", endDate: now } });
      revoked.push({ userId: row.userId, name: row.package.name });
    }
  }

  if (revoked.length) {
    await tx.notification.createMany({
      data: revoked.map(pkg => ({
        userId: pkg.userId,
        type: "PACKAGE_CANCELLED" as const,
        title: `Package cancelled: ${pkg.name}`,
        body: "Your payment was refunded, so this package is no longer active.",
        link: "/mydashboard/seller/packages",
      })),
    });
  }
  return revoked;
}

function notifyAccessRemoved(pkg: RevokedPackage) {
  void prisma.user
    .findUnique({ where: { id: pkg.userId }, select: { email: true, name: true } })
    .then(user => {
      if (!user?.email) return;
      const email = packageAccessRemovedEmail({ userName: user.name, packageName: pkg.name });
      sendTransactionalEmail({ kind: "chapa.refund-access-removed", to: user.email, ...email });
    })
    .catch(error => console.error("[chapa] refund email failed:", error));
}

/** Applies the purchase policy recorded at checkout (upgrade, renewal) to the fulfilled row. */
function purchaseFieldsFromIntent(stored: Prisma.JsonValue | null) {
  const quote = stored as { kind?: string; replaces?: string[]; creditEtb?: number; startsAt?: string | null } | null;
  if (!quote?.kind) return {};
  return {
    purchaseKind: quote.kind,
    replacesSubscriptionIds: quote.replaces ?? [],
    upgradeCredit: quote.creditEtb && quote.creditEtb > 0 ? quote.creditEtb : null,
    scheduledStartAt: quote.startsAt ? new Date(quote.startsAt) : null,
  };
}
