import { getServerExchangeRate } from "@/lib/exchange-rate";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { convertUsdToEtb } from "@/lib/currency-formatting";
import { activatePendingSubscription } from "@/lib/new-pkgcontroller/activation";
import { fail } from "@/lib/new-pkgcontroller/errors";
import { paymentChannel, validateCoverage } from "@/lib/new-pkgcontroller/policy";
import prisma from "@/lib/prisma";
import { hasActiveCompany } from "@/lib/seller-onboarding-checkout";
import { isSafeOnboardingDestination } from "@/lib/seller-onboarding-journey";
import { initializeChapaTransaction } from "./client";
import { assertWithinChapaLimit, chapaCustomerEmail } from "./package-checkout";
import { reconcileChapaPackagePayment, reconcileOpenOnboardingChapaPayments } from "./package-payments";
import { withScopedLock } from "@/lib/new-pkgcontroller/locking";
import { assertNoUnusedOnboardingPayment, settleOpenOnboardingPayments } from "@/lib/seller-onboarding-payment-guard";

const snapshotSchema = z.array(z.object({
  id: z.string(),
  name: z.string(),
  marketplaces: z.array(z.string()),
  price: z.string(),
  currency: z.string(),
  termMonths: z.number().int(),
  termDays: z.number().int(),
  maxListings: z.number().int(),
  services: z.array(z.string()),
})).min(1).max(5);

export type PaidChapaOnboardingCheckout = Awaited<ReturnType<typeof getPaidChapaSellerOnboardingCheckout>>;

/** Onboarding page that resumes business details for a paid Chapa checkout. */
export function onboardingResumePath(destination: string, transactionReference: string) {
  return returnUrl(destination, transactionReference);
}

function returnUrl(destination: string, transactionReference: string) {
  const [path, query = ""] = destination.split("#")[0].split("?");
  const search = new URLSearchParams(query);
  search.set("chapa_tx_ref", transactionReference);
  return `${path}?${search.toString()}`;
}

/** Open checkouts older than this are left to the sweep instead of being re-asked. */
const RECENT_CHECKOUT_MS = 24 * 60 * 60_000;

/**
 * Business-details page for a paid "become a seller" Chapa payment that no
 * workspace has used yet, or null. Sell entry points send the person there
 * instead of selling them the same packages again. A recent checkout whose
 * browser return and webhook were both missed is asked about first.
 */
export async function unclaimedOnboardingResumePath(userId: string): Promise<string | null> {
  const open = await prisma.chapaPaymentIntent.count({
    where: {
      userId,
      purpose: "SELLER_ONBOARDING",
      status: { in: ["CREATED", "PENDING"] },
      checkoutUrl: { not: null },
      createdAt: { gt: new Date(Date.now() - RECENT_CHECKOUT_MS) },
    },
  });
  if (open) await reconcileOpenOnboardingChapaPayments(userId).catch(() => undefined);

  const paid = await prisma.chapaPaymentIntent.findFirst({
    where: { userId, purpose: "SELLER_ONBOARDING", status: "SUCCEEDED", claimedAt: null, resolvedAt: null },
    orderBy: { paidAt: "desc" },
    select: { transactionReference: true, onboardingDestination: true, returnPath: true },
  });
  return paid ? returnUrl(paid.onboardingDestination ?? paid.returnPath, paid.transactionReference) : null;
}

export async function createChapaSellerOnboardingCheckout(input: {
  userId: string;
  email: string;
  name?: string | null;
  planIds: string[];
  destination: string;
  baseUrl: string;
}) {
  if (!isSafeOnboardingDestination(input.destination)) fail(400, "Invalid seller onboarding destination.");
  const email = chapaCustomerEmail([input.email]);
  if (await hasActiveCompany(input.userId)) {
    fail(409, "You already have a seller workspace. Buy packages from your seller dashboard.");
  }

  const planIds = [...new Set(input.planIds)];
  const plans = await prisma.newPkgPlan.findMany({ where: { id: { in: planIds }, isActive: true } });
  if (plans.length !== planIds.length) fail(404, "A selected package is no longer available. Please choose again.");
  // Chapa is the ETB gateway for every paid package (USD prices are converted).
  if (plans.some(plan => paymentChannel(plan) === "FREE")) {
    fail(400, "Free packages do not require payment.");
  }
  const covered = [...new Set(plans.flatMap(plan => plan.marketplaces))];
  if (!validateCoverage(covered, plans)) fail(400, "Selected packages must not cover the same marketplace twice.");

  const exchangeRate = await getServerExchangeRate();
  const amountEtb = plans.reduce((sum, plan) => {
    const price = Number(plan.price);
    return sum + (plan.currency.toUpperCase() === "USD" ? convertUsdToEtb(price, exchangeRate) : price);
  }, 0);
  if (!Number.isFinite(amountEtb) || amountEtb <= 0) fail(400, "Package total is invalid.");
  assertWithinChapaLimit(amountEtb);

  const transactionReference = `te-onboard-${randomUUID()}`;
  const snapshot = plans.map(plan => ({
    id: plan.id,
    name: plan.name,
    marketplaces: plan.marketplaces,
    price: plan.price.toString(),
    currency: plan.currency,
    termMonths: plan.termMonths,
    termDays: plan.termDays,
    maxListings: plan.maxListings,
    services: plan.services,
  }));
  const amount = new Prisma.Decimal(amountEtb.toFixed(2));
  // Settle or close earlier checkouts with Chapa first, so a dead one is never resumed.
  await reconcileOpenOnboardingChapaPayments(input.userId);
  // One open payment per person: never charge twice for the same onboarding.
  const reservation = await withScopedLock(`seller-onboarding:user:${input.userId}`, async tx => {
    await assertNoUnusedOnboardingPayment(tx, input.userId, input.email);
    const open = await settleOpenOnboardingPayments(tx, {
      userId: input.userId,
      planIds: plans.map(plan => plan.id),
      gateway: "CHAPA",
      amountEtb: amount.toString(),
    });
    if (open.resumeChapa) return { resumed: open.resumeChapa };
    const created = await tx.chapaPaymentIntent.create({
      data: {
        transactionReference,
        purpose: "SELLER_ONBOARDING",
        userId: input.userId,
        newPkgPlanIds: plans.map(plan => plan.id),
        onboardingDestination: input.destination,
        onboardingPlanSnapshot: snapshot,
        amount,
        currency: "ETB",
        returnPath: input.destination,
      },
    });
    return { intent: created };
  });
  if ("resumed" in reservation && reservation.resumed) return reservation.resumed;
  const intent = reservation.intent!;

  const names = (input.name || "TradeEthiopia Customer").trim().split(/\s+/);
  try {
    const checkout = await initializeChapaTransaction({
      amount: amount.toNumber(),
      currency: "ETB",
      email,
      firstName: names[0] || "Customer",
      lastName: names.slice(1).join(" ") || "Customer",
      title: "Seller packages",
      description: `${plans.length} TradeEthiopia seller package${plans.length === 1 ? "" : "s"}`,
      returnPath: input.destination,
      transactionReference,
      callbackUrl: `${input.baseUrl}/api/payments/chapa/callback`,
      // No query string: Chapa may HTML-encode "&", which loses the reference.
      // The return route sends the payer to business details or back to payment.
      returnUrl: `${input.baseUrl}/api/payments/chapa/return/${encodeURIComponent(transactionReference)}`,
    });
    await prisma.chapaPaymentIntent.update({
      where: { id: intent.id },
      data: { status: "PENDING", checkoutUrl: checkout.checkoutUrl },
    });
    return { checkoutUrl: checkout.checkoutUrl, transactionReference };
  } catch (error) {
    await prisma.chapaPaymentIntent.update({
      where: { id: intent.id },
      data: { status: "FAILED", failureReason: "Chapa checkout initialization failed." },
    });
    throw error;
  }
}

export async function getPaidChapaSellerOnboardingCheckout(transactionReference: string, userId: string) {
  const owned = await prisma.chapaPaymentIntent.findUnique({ where: { transactionReference } });
  if (!owned || owned.userId !== userId || owned.purpose !== "SELLER_ONBOARDING") {
    fail(403, "This payment does not belong to your account.");
  }
  const intent = await reconcileChapaPackagePayment(transactionReference);
  if (intent.status === "NEEDS_REVIEW") {
    fail(409, "Your payment was received and is being reviewed by our team. We will contact you shortly.");
  }
  if (intent.status !== "SUCCEEDED") fail(402, "Payment has not been completed yet.");
  const plans = snapshotSchema.parse(intent.onboardingPlanSnapshot);
  return { intent, plans };
}

export async function describePaidChapaCheckout(checkout: PaidChapaOnboardingCheckout) {
  return {
    transactionReference: checkout.intent.transactionReference,
    claimed: Boolean(checkout.intent.claimedAt),
    amountTotal: Number(checkout.intent.amount),
    currency: checkout.intent.currency,
    packages: checkout.plans.map(plan => ({
      id: plan.id,
      name: plan.name,
      price: Number(plan.price),
      currency: plan.currency,
      marketplaces: plan.marketplaces,
    })),
  };
}

export async function claimChapaSellerOnboardingCheckout(
  tx: Prisma.TransactionClient,
  input: { companyId: string; userId: string; checkout: PaidChapaOnboardingCheckout },
) {
  await tx.$queryRaw`SELECT id FROM "chapa_payment_intents" WHERE id = ${input.checkout.intent.id} FOR UPDATE`;
  const intent = await tx.chapaPaymentIntent.findUniqueOrThrow({ where: { id: input.checkout.intent.id } });
  if (intent.claimedAt) fail(409, "This payment has already been used to set up a seller workspace.");

  const requestKey = randomUUID();
  const selected = [...new Set(input.checkout.plans.flatMap(plan => plan.marketplaces))];
  const now = new Date();
  const rows = [];
  for (const plan of input.checkout.plans) {
    const row = await tx.newPkgSubscription.create({
      data: {
        userId: input.userId,
        companyId: input.companyId,
        planId: plan.id,
        requestKey,
        selectedMarketplaces: selected,
        planName: plan.name,
        marketplaces: plan.marketplaces,
        price: new Prisma.Decimal(plan.price),
        currency: plan.currency,
        termMonths: plan.termMonths,
        termDays: plan.termDays,
        maxListings: plan.maxListings,
        services: plan.services,
        paymentMethod: "CHAPA",
        checkoutSessionId: intent.transactionReference,
        events: { create: { actorId: input.userId, action: "REQUEST", eventType: "CHECKOUT_STARTED", newStatus: "PENDING" } },
      },
    });
    rows.push(row);
  }

  for (const [index, row] of rows.entries()) {
    const suffix = rows.length === 1 ? "" : `:${index + 1}`;
    await activatePendingSubscription(tx, row, {
      actorId: "system:chapa",
      paidAmount: Number(row.price),
      paidAt: intent.paidAt || now,
      paymentReference: `chapa:${intent.providerReference || intent.transactionReference}${suffix}`,
      note: "Paid through Chapa during seller onboarding.",
    }, now);
  }

  await tx.chapaPaymentIntent.update({
    where: { id: intent.id },
    data: { companyId: input.companyId, claimedAt: now },
  });
  return { activated: rows.length, pendingReview: 0 };
}
