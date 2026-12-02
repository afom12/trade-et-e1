import { reconcileOpenChapaPayments } from "@/lib/payments/chapa/package-payments";
import type { Prisma, NewPkgSubscription } from "@/app/generated/prisma/client";
import { createAdminNotifications } from "@/features/notifications/server/notify";
import { packageRequestNotification } from "./request-notifications";
import { withCompanyLock } from "./locking";
import { paymentChannel, validateCoverage } from "./policy";
import { fail } from "./errors";
import { assertCompanyCountryAllowsPurchase } from "./country-policy";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { settleOpenPayments } from "./open-payments";
import { decidePurchase, loadHeldPackages, purchaseFields, quotedCharge } from "./purchase-policy";

type Tx = Prisma.TransactionClient;

export type NewPkgRequestInput = {
  userId: string;
  userName: string;
  companyId: string;
  requestKey: string;
  marketplaces: string[];
  planIds: string[];
  /** Marks the admin alert as a bank-transfer (proforma) request. */
  bankTransfer?: boolean;
};

const same = (a: string[], b: string[]) => [...a].sort().join(",") === [...b].sort().join(",");

/**
 * Creates PENDING manual-payment subscriptions for the company and alerts
 * admins, under the company lock. A repeated requestKey replays the original
 * rows. `afterCreate` runs in the same transaction, only for new rows.
 * The caller has already confirmed the user manages the company.
 */
export async function createNewPkgRequest(
  input: NewPkgRequestInput,
  afterCreate?: (tx: Tx, subscriptions: NewPkgSubscription[]) => Promise<void>,
): Promise<{ subscriptions: NewPkgSubscription[]; replayed: boolean }> {
  await reconcileOpenChapaPayments(input.companyId);
  return withCompanyLock(input.companyId, async tx => {
    const previous = await tx.newPkgSubscription.findMany({
      where: { companyId: input.companyId, requestKey: input.requestKey },
    });
    if (previous.length) {
      if (
        !same(previous.map(s => s.planId), input.planIds) ||
        !same(previous[0].selectedMarketplaces, input.marketplaces) ||
        previous[0].userId !== input.userId
      ) {
        fail(409, "Request key was used for a different request.");
      }
      return { subscriptions: previous, replayed: true };
    }

    const plans = await tx.newPkgPlan.findMany({ where: { id: { in: input.planIds }, isActive: true } });
    if (plans.length !== input.planIds.length) fail(404, "A selected package is unavailable.");
    if (!validateCoverage(input.marketplaces, plans)) {
      fail(400, "Packages must cover all selected marketplaces without overlapping each other.");
    }
    const covered = [...new Set(plans.flatMap(p => p.marketplaces))];
    // A free package request is not a bank transfer, so only the marketplace rule applies.
    const paid = plans.some(p => paymentChannel(p) !== "FREE");
    await assertCompanyCountryAllowsPurchase(tx, input.companyId, { marketplaces: covered, gateway: paid ? "MANUAL" : undefined });
    // Close any open card or Chapa checkout for these marketplaces first.
    await settleOpenPayments(tx, {
      companyId: input.companyId,
      marketplaces: covered,
      planIds: input.planIds,
      gateway: "MANUAL",
      actorId: input.userId,
    });
    if (
      await tx.newPkgSubscription.findFirst({
        where: { companyId: input.companyId, status: "PENDING", marketplaces: { hasSome: covered } },
      })
    ) {
      fail(409, "An overlapping package request is already pending.");
    }

    // Upgrade-only / renewal policy: price each plan against what the company holds.
    const now = new Date();
    const exchangeRate = await getServerExchangeRate();
    const quotes = new Map<string, ReturnType<typeof decidePurchase>>();
    for (const plan of plans) {
      const quote = decidePurchase(plan, await loadHeldPackages(tx, input.companyId, plan.marketplaces, now), now, exchangeRate);
      if (quote.blocked) fail(409, quote.blocked.message);
      quotes.set(plan.id, quote);
    }

    const subscriptions: NewPkgSubscription[] = [];
    for (const plan of plans) {
      const quote = quotes.get(plan.id)!;
      const paid = Number(plan.price) > 0;
      const subscription = await tx.newPkgSubscription.create({
        data: {
          userId: input.userId,
          companyId: input.companyId,
          planId: plan.id,
          requestKey: input.requestKey,
          selectedMarketplaces: input.marketplaces,
          planName: plan.name,
          marketplaces: plan.marketplaces,
          // Upgrades are invoiced net of the credit for unused time.
          price: paid ? quotedCharge(quote, plan.currency) : plan.price,
          currency: plan.currency,
          catalogPrice: plan.price,
          catalogCurrency: plan.currency,
          ...(paid ? purchaseFields(quote, plan.currency, exchangeRate) : { purchaseKind: "NEW" }),
          termMonths: plan.termMonths,
          termDays: plan.termDays,
          maxListings: plan.maxListings,
          services: plan.services,
          events: {
            create: {
              actorId: input.userId,
              action: "REQUEST",
              eventType: "SUBSCRIPTION_REQUESTED",
              newStatus: "PENDING",
            },
          },
        },
      });
      subscriptions.push(subscription);
    }
    if (afterCreate) await afterCreate(tx, subscriptions);
    await createAdminNotifications(tx, subscriptions.map(subscription => packageRequestNotification({
      id: subscription.id,
      planName: subscription.planName,
      requestedBy: input.userName,
      createdAt: subscription.createdAt,
      source: "manager",
      cardCheckout: false,
      bankTransfer: input.bankTransfer,
    })));
    return { subscriptions, replayed: false };
  });
}
