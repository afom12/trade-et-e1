import { getServerExchangeRate } from "@/lib/exchange-rate";
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { activatePendingSubscription } from "@/lib/new-pkgcontroller/activation";
import { recordAuditEvent } from "@/lib/new-pkgcontroller/audit";
import { fail } from "@/lib/new-pkgcontroller/errors";
import { logger } from "@/lib/new-pkgcontroller/logger";
import { paymentChannel, validateCoverage } from "@/lib/new-pkgcontroller/policy";
import { assertCountryAllowsPurchase, assertCompanyCountryAllowsPurchase, scopeCompanyPlans } from "@/lib/new-pkgcontroller/country-policy";
import { scopeAllAccessPlanForCountry } from "@/lib/seller-country-markets";
import { reconcileOpenOnboardingChapaPayments } from "@/lib/payments/chapa/package-payments";
import { minorUnits, stripeChargeForPlan, stripePaymentReference, STRIPE_ACTOR } from "@/lib/new-pkgcontroller/stripe-checkout";
import { getExchangeRate } from "@/lib/currency-formatting";
import { isSafeOnboardingDestination, onboardingReturnPath } from "@/lib/seller-onboarding-journey";
import { withScopedLock } from "@/lib/new-pkgcontroller/locking";
import { assertNoUnusedOnboardingPayment, settleOpenOnboardingPayments } from "@/lib/seller-onboarding-payment-guard";

type Tx = Prisma.TransactionClient;
type Plan = Awaited<ReturnType<typeof prisma.newPkgPlan.findMany>>[number];

/**
 * Stripe metadata marker for card packages paid before the seller's company
 * exists. The webhook ignores this flow: the session is claimed (and the
 * subscriptions activated) when the business details form creates the company.
 */
export const SELLER_ONBOARDING_CHECKOUT_FLOW = "SELLER_ONBOARDING_PURCHASE";

export type PaidOnboardingCheckout = {
  id: string;
  paymentIntentId: string;
  planIds: string[];
  amountTotal: number;
  currency: string;
  exchangeRate: number;
  businessCountryCode?: string;
};

/** Publishable key for embedded checkout, only when its mode matches the secret key. */
function embeddedPublishableKey() {
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const secret = process.env.STRIPE_SECRET_KEY ?? process.env.STRIPE_TEST_SECRET_KEY ?? "";
  if (!publishable) return null;
  const sameMode =
    (publishable.startsWith("pk_test_") && secret.startsWith("sk_test_")) ||
    (publishable.startsWith("pk_live_") && secret.startsWith("sk_live_"));
  return sameMode ? publishable : null;
}

/** User must not own a seller company yet; existing sellers buy from the Packages page. */
export async function hasActiveCompany(userId: string, client: Tx | typeof prisma = prisma) {
  const membership = await client.companyMember.findFirst({
    where: { userId, status: "ACTIVE" },
    select: { companyId: true },
  });
  return Boolean(membership);
}

/**
 * Creates a Stripe Checkout session in USD for paid packages chosen in the
 * Become-seller journey. Returns an embedded client secret when a matching
 * publishable key is configured, otherwise a hosted Checkout URL.
 */
export async function createSellerOnboardingCheckout(input: {
  userId: string;
  email: string;
  planIds: string[];
  destination: string;
  baseUrl: string;
  /** Business country chosen on the checkout page; omitted means Ethiopia. */
  businessCountryCode?: string;
}) {
  if (!isSafeOnboardingDestination(input.destination)) fail(400, "Invalid seller onboarding destination.");
  if (await hasActiveCompany(input.userId)) {
    fail(409, "You already have a seller workspace. Buy packages from your seller dashboard.");
  }

  const planIds = [...new Set(input.planIds)];
  const plans = (await prisma.newPkgPlan.findMany({ where: { id: { in: planIds }, isActive: true } }))
    .map(plan => scopeAllAccessPlanForCountry(plan, input.businessCountryCode));
  if (plans.length !== planIds.length) fail(404, "A selected package is no longer available. Please choose again.");
  if (plans.some(plan => paymentChannel(plan) === "FREE")) {
    fail(400, "Free packages do not require card payment.");
  }
  const covered = [...new Set(plans.flatMap(plan => plan.marketplaces))];
  if (!validateCoverage(covered, plans)) fail(400, "Selected packages must not cover the same marketplace twice.");
  assertCountryAllowsPurchase(input.businessCountryCode, { marketplaces: covered, gateway: "STRIPE" });

  const publishableKey = embeddedPublishableKey();
  // Settle or close earlier Chapa checkouts first, so a paid one is never paid twice.
  await reconcileOpenOnboardingChapaPayments(input.userId);
  // One open payment per person: resume the identical card checkout, close
  // any other open onboarding checkout, refuse if a payment is already made.
  const open = await withScopedLock(`seller-onboarding:user:${input.userId}`, async tx => {
    await assertNoUnusedOnboardingPayment(tx, input.userId, input.email);
    return settleOpenOnboardingPayments(tx, { userId: input.userId, planIds: plans.map(plan => plan.id), gateway: "STRIPE" });
  });
  const resumable = open.resumeStripe;
  if (resumable) {
    const embedded = resumable.ui_mode === "embedded";
    if (embedded && publishableKey && resumable.client_secret) return { clientSecret: resumable.client_secret, publishableKey };
    if (!embedded && !publishableKey && resumable.url) return { url: resumable.url };
    // Display mode changed since it was opened: replace it.
    await getStripe().checkout.sessions.expire(resumable.id);
  }
  const exchangeRate = await getServerExchangeRate();
  const returnUrl = `${input.baseUrl}${onboardingReturnPath(input.destination)}`;
  const metadata = {
    flow: SELLER_ONBOARDING_CHECKOUT_FLOW,
    userId: input.userId,
    planIds: plans.map(plan => plan.id).join(","),
    exchangeRate: String(exchangeRate),
    businessCountryCode: input.businessCountryCode || "ET",
  };
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: input.email,
    client_reference_id: input.userId,
    line_items: plans.map(plan => {
      const charge = stripeChargeForPlan(plan, exchangeRate);
      return {
      quantity: 1,
      price_data: {
        currency: charge.currency.toLowerCase(),
        unit_amount: minorUnits(charge.amount),
        product_data: { name: plan.name, description: plan.description },
      },
    }; }),
    metadata,
    payment_intent_data: { metadata },
    ...(publishableKey
      ? { ui_mode: "embedded" as const, return_url: returnUrl }
      : { success_url: returnUrl, cancel_url: `${input.baseUrl}/seller-package-checkout?status=cancelled` }),
  });

  return publishableKey
    ? { clientSecret: session.client_secret, publishableKey }
    : { url: session.url };
}

function readPaidSession(session: Stripe.Checkout.Session, userId: string): PaidOnboardingCheckout {
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (session.metadata?.flow !== SELLER_ONBOARDING_CHECKOUT_FLOW || session.metadata.userId !== userId) {
    fail(403, "This payment does not belong to your account.");
  }
  if (session.status !== "complete" || session.payment_status !== "paid" || !paymentIntentId) {
    fail(402, "Payment has not been completed yet.");
  }
  return {
    id: session.id,
    paymentIntentId: paymentIntentId!,
    planIds: (session.metadata?.planIds ?? "").split(",").filter(Boolean),
    amountTotal: session.amount_total ?? 0,
    currency: (session.currency ?? "").toUpperCase(),
    exchangeRate: Number(session.metadata?.exchangeRate) || getExchangeRate(),
    businessCountryCode: session.metadata?.businessCountryCode,
  };
}

/** Verifies with Stripe that the session is paid and owned by the user. */
export async function getPaidSellerOnboardingCheckout(sessionId: string, userId: string) {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  return readPaidSession(session, userId);
}

/** Paid packages for the receipt shown on the business details form. */
export async function describePaidCheckout(checkout: PaidOnboardingCheckout) {
  const [plans, claimed] = await Promise.all([
    prisma.newPkgPlan.findMany({
      where: { id: { in: checkout.planIds } },
      select: { id: true, name: true, price: true, currency: true, marketplaces: true },
    }),
    prisma.newPkgSubscription.findFirst({ where: { checkoutSessionId: checkout.id }, select: { id: true } }),
  ]);
  return {
    sessionId: checkout.id,
    claimed: Boolean(claimed),
    amountTotal: checkout.amountTotal / 100,
    currency: checkout.currency,
    packages: plans.map(plan => ({ ...scopeAllAccessPlanForCountry(plan, checkout.businessCountryCode), price: Number(plan.price) })),
  };
}

function subscriptionData(plan: Plan, input: { userId: string; companyId: string; requestKey: string; selected: string[]; stripeExchangeRate?: number }) {
  const stripeCharge = input.stripeExchangeRate ? stripeChargeForPlan(plan, input.stripeExchangeRate) : null;
  return {
    userId: input.userId,
    companyId: input.companyId,
    planId: plan.id,
    requestKey: input.requestKey,
    selectedMarketplaces: input.selected,
    planName: plan.name,
    marketplaces: plan.marketplaces,
    price: stripeCharge?.amount ?? plan.price,
    currency: stripeCharge?.currency ?? plan.currency,
    catalogPrice: stripeCharge ? plan.price : null,
    catalogCurrency: stripeCharge ? plan.currency : null,
    exchangeRate: stripeCharge && plan.currency === "ETB" ? input.stripeExchangeRate : null,
    termMonths: plan.termMonths,
    termDays: plan.termDays,
    maxListings: plan.maxListings,
    services: plan.services,
  };
}

/**
 * Turns a paid onboarding checkout into ACTIVE subscriptions for the new
 * company. Runs inside the caller's company-creation transaction. A session
 * can be claimed once; a price change since payment leaves the rows PENDING
 * with the payment recorded so an admin can resolve them in Package Manager.
 */
export async function claimSellerOnboardingCheckout(
  tx: Tx,
  input: { companyId: string; userId: string; checkout: PaidOnboardingCheckout },
) {
  const { checkout } = input;
  if (await tx.newPkgSubscription.findFirst({ where: { checkoutSessionId: checkout.id }, select: { id: true } })) {
    fail(409, "This payment has already been used to set up a seller workspace.");
  }
  const plans = await scopeCompanyPlans(tx, input.companyId,
    await tx.newPkgPlan.findMany({ where: { id: { in: checkout.planIds } }, orderBy: { id: "asc" } }));
  if (!plans.length || plans.length !== new Set(checkout.planIds).size) {
    fail(409, "A paid package could not be found. Please contact TradeEthiopia support with your payment receipt.");
  }

  const requestKey = randomUUID();
  const selected = [...new Set(plans.flatMap(plan => plan.marketplaces))];
  await assertCompanyCountryAllowsPurchase(tx, input.companyId, { marketplaces: selected, gateway: "STRIPE" });
  const rows = [];
  for (const plan of plans) {
    rows.push(await tx.newPkgSubscription.create({
      data: {
        ...subscriptionData(plan, { userId: input.userId, companyId: input.companyId, requestKey, selected, stripeExchangeRate: checkout.exchangeRate }),
        paymentMethod: "STRIPE",
        checkoutSessionId: checkout.id,
        events: {
          create: { actorId: input.userId, action: "REQUEST", eventType: "CHECKOUT_STARTED", newStatus: "PENDING" },
        },
      },
    }));
  }

  const now = new Date();
  const references = rows.map((_, i) => stripePaymentReference(checkout.paymentIntentId, i, rows.length));
  const expected = rows.reduce((sum, row) => sum + minorUnits(row.price), 0);
  const matches = checkout.amountTotal === expected && rows.every(row => row.currency === checkout.currency);

  if (!matches) {
    logger.error("SELLER_ONBOARDING_PAYMENT_NEEDS_REVIEW", { checkoutSessionId: checkout.id, expected, paid: checkout.amountTotal });
    for (const [i, row] of rows.entries()) {
      await tx.newPkgSubscription.update({
        where: { id: row.id },
        data: { paymentReference: references[i], paidAt: now, paidAmount: row.price },
      });
      await recordAuditEvent(tx, {
        subscriptionId: row.id,
        actorId: STRIPE_ACTOR,
        action: "PAYMENT_RECEIVED",
        eventType: "STRIPE_PAYMENT_NEEDS_REVIEW",
        previousStatus: "PENDING",
        newStatus: "PENDING",
        note: `Card payment ${references[i]} does not match current package prices. Admin review required.`,
      });
    }
    return { activated: 0, pendingReview: rows.length };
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
        note: "Paid by card during seller onboarding.",
      },
      now,
    );
  }
  return { activated: rows.length, pendingReview: 0 };
}

/**
 * Files free packages from the onboarding cart as PENDING requests for admin
 * approval. Every positive-price plan is handled by the selected provider.
 */
export async function requestOnboardingLocalPackages(
  tx: Tx,
  input: { companyId: string; userId: string; planIds: string[] },
) {
  if (!input.planIds.length) return 0;
  const found = await tx.newPkgPlan.findMany({ where: { id: { in: [...new Set(input.planIds)] }, isActive: true } });
  const plans: Plan[] = [];
  for (const id of input.planIds) {
    const plan = found.find(candidate => candidate.id === id);
    if (!plan || paymentChannel(plan) !== "FREE" || plans.includes(plan)) continue;
    if (plans.some(kept => kept.marketplaces.some(m => plan.marketplaces.includes(m)))) continue;
    plans.push(plan);
  }
  if (!plans.length) return 0;

  const requestKey = randomUUID();
  const selected = [...new Set(plans.flatMap(plan => plan.marketplaces))];
  for (const plan of plans) {
    await tx.newPkgSubscription.create({
      data: {
        ...subscriptionData(plan, { userId: input.userId, companyId: input.companyId, requestKey, selected }),
        events: {
          create: { actorId: input.userId, action: "REQUEST", eventType: "SUBSCRIPTION_REQUESTED", newStatus: "PENDING" },
        },
      },
    });
  }
  return plans.length;
}
