import { Prisma } from "@/app/generated/prisma/client";
import { recordAuditEvent } from "./audit";
import { fail } from "./errors";
import { logger } from "./logger";
import { termEnd } from "./policy";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { decidePurchase, loadHeldPackages, type PurchaseQuote } from "./purchase-policy";

type Tx = Prisma.TransactionClient;

/**
 * Returns the company's live subscriptions that a new subscription covering
 * `marketplaces` would replace. Paid packages stack: each runs its own term
 * and adds its listing allowance, so buying again or upgrading never replaces
 * paid access. A paid package replaces overlapping Free plans, and a Free plan
 * renews an overlapping Free plan but cannot be added while paid access exists.
 */
export async function replaceableSubscriptions(
  tx: Tx,
  target: { companyId: string; marketplaces: string[]; price: number },
  now: Date,
) {
  const overlapping = await tx.newPkgSubscription.findMany({
    where: {
      companyId: target.companyId,
      status: "ACTIVE",
      marketplaces: { hasSome: target.marketplaces },
      OR: [{ endDate: null }, { endDate: { gt: now } }],
    },
  });

  if (target.price === 0 && overlapping.some(s => Number(s.price) > 0)) {
    fail(409, "Cancel paid access before switching to Free.");
  }
  return overlapping.filter(s => Number(s.price) === 0);
}

export interface ActivationInput {
  actorId: string;
  paidAmount: number;
  paidAt: Date | null;
  paymentReference: string | null;
  note?: string;
}

type ActivatableRow = {
  id: string;
  companyId: string;
  status: string;
  planId: string;
  planName: string;
  marketplaces: string[];
  services: string[];
  maxListings: number;
  termMonths: number;
  termDays: number;
  price: Prisma.Decimal | number | string;
  currency: string;
  purchaseKind?: string | null;
  replacesSubscriptionIds?: string[];
  scheduledStartAt?: Date | null;
};

/**
 * Re-checks, at the moment money is applied, that the purchase is still what
 * the buyer paid for. A second payment for something the company already holds
 * (two tabs, two gateways, a race) is refused here, so the caller records it for
 * review and refund instead of granting a duplicate package.
 */
export async function confirmPurchaseAtActivation(tx: Tx, row: ActivatableRow, now: Date): Promise<PurchaseQuote> {
  const held = (await loadHeldPackages(tx, row.companyId, row.marketplaces, now)).filter(h => h.id !== row.id);
  const quote = decidePurchase(
    {
      id: row.planId,
      name: row.planName,
      marketplaces: row.marketplaces,
      services: row.services,
      maxListings: row.maxListings,
      termMonths: row.termMonths,
      termDays: row.termDays,
      price: row.price,
      currency: row.currency,
    },
    held,
    now,
    await getServerExchangeRate(),
  );
  // An upgrade's credit was already deducted at checkout; a tiny remaining
  // price is not a reason to refuse the paid upgrade now.
  const blocked = quote.blocked && quote.blocked.code !== "CREDIT_COVERS_PRICE" ? quote.blocked : null;
  const duplicate = (detail: string) =>
    fail(409, `Possible duplicate payment for ${row.planName}: ${detail} The payment must be reviewed and refunded if it was not intended.`);

  if (blocked) duplicate(blocked.message);
  if (Number(row.price) === 0) return quote;

  const paidFor = row.purchaseKind ?? null;
  if (paidFor === "NEW" && quote.kind !== "NEW") {
    duplicate("the company already holds a package on these marketplaces.");
  }
  if (paidFor === "UPGRADE") {
    const allowed = new Set(row.replacesSubscriptionIds ?? []);
    const extra = quote.replaces.filter(r => !allowed.has(r.id));
    if (extra.length) duplicate(`${extra.map(r => r.planName).join(", ")} was activated after this upgrade was priced.`);
  }
  if (paidFor === "RENEWAL" && quote.kind === "UPGRADE") {
    duplicate("this renewal no longer matches the packages the company holds.");
  }
  return quote;
}

/**
 * Activates a PENDING subscription (row must already be locked by the caller).
 * Applies the purchase policy: an upgrade ends the packages it replaces, a
 * renewal starts when the current package ends, and overlapping Free plans are
 * REPLACED. A duplicate payment is refused (see confirmPurchaseAtActivation).
 * Shared by admin approval of local payments, Stripe and Chapa fulfilment.
 */
export async function activatePendingSubscription(
  tx: Tx,
  current: ActivatableRow,
  input: ActivationInput,
  now: Date,
) {
  if (input.paymentReference) {
    const existingRef = await tx.newPkgSubscription.findFirst({
      where: { paymentReference: input.paymentReference, id: { not: current.id } },
    });
    if (existingRef) {
      logger.duplicatePaymentAttempt(input.actorId, input.paymentReference, { subscriptionId: current.id });
      fail(
        409,
        `Payment reference "${input.paymentReference}" is already recorded on another subscription. Enter the unique bank or transfer reference for this payment.`,
      );
    }
  }

  const quote = await confirmPurchaseAtActivation(tx, current, now);
  const freePlans = await replaceableSubscriptions(
    tx,
    { companyId: current.companyId, marketplaces: current.marketplaces, price: input.paidAmount },
    now,
  );
  const upgraded = quote.kind === "UPGRADE"
    ? await tx.newPkgSubscription.findMany({ where: { id: { in: quote.replaces.map(r => r.id) }, status: "ACTIVE" } })
    : [];
  const overlapping = [...freePlans, ...upgraded.filter(u => !freePlans.some(f => f.id === u.id))];

  for (const old of overlapping) {
    await tx.newPkgSubscription.update({
      where: { id: old.id },
      data: { status: "REPLACED", endDate: now },
    });
    await recordAuditEvent(tx, {
      subscriptionId: old.id,
      actorId: input.actorId,
      action: "REPLACED",
      eventType: quote.kind === "UPGRADE" && Number(old.price) > 0 ? "SUBSCRIPTION_UPGRADED" : "SUBSCRIPTION_REPLACED",
      previousStatus: old.status,
      newStatus: "REPLACED",
      replacementSubscriptionId: current.id,
      note: quote.kind === "UPGRADE" && Number(old.price) > 0 ? `Upgraded to ${current.planName}` : `Replaced by ${current.id}`,
    });
  }

  // A renewal starts when the package it renews ends, so no days are lost or doubled.
  const startDate = quote.kind === "RENEWAL" && quote.startsAt && new Date(quote.startsAt) > now ? new Date(quote.startsAt) : now;

  const updated = await tx.newPkgSubscription.update({
    where: { id: current.id },
    data: {
      reviewedBy: input.actorId,
      reviewNote: input.note,
      status: "ACTIVE",
      startDate,
      endDate: termEnd(startDate, current.termMonths, current.termDays),
      purchaseKind: current.purchaseKind ?? quote.kind,
      approvedAt: now,
      paidAmount: input.paidAmount,
      paidAt: input.paidAt,
      paymentReference: input.paymentReference,
    },
  });

  await recordAuditEvent(tx, {
    subscriptionId: current.id,
    actorId: input.actorId,
    action: "APPROVE",
    eventType: "SUBSCRIPTION_APPROVED",
    previousStatus: current.status,
    newStatus: "ACTIVE",
    note: input.note,
    metadata: {
      paidAmount: input.paidAmount,
      paidAt: input.paidAt,
      paymentReference: input.paymentReference,
      replacedSubscriptionIds: overlapping.map(s => s.id),
      purchaseKind: current.purchaseKind ?? quote.kind,
      startsAt: startDate,
    },
  });

  return updated;
}
