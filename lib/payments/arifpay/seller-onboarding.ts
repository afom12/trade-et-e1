import { randomUUID } from "node:crypto";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { convertUsdToEtb } from "@/lib/currency-formatting";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { HttpError, fail } from "@/lib/new-pkgcontroller/errors";
import { activatePendingSubscription } from "@/lib/new-pkgcontroller/activation";
import { paymentChannel, validateCoverage } from "@/lib/new-pkgcontroller/policy";
import { withScopedLock } from "@/lib/new-pkgcontroller/locking";
import { assertNoUnusedOnboardingPayment, settleOpenOnboardingPayments } from "@/lib/seller-onboarding-payment-guard";
import { hasActiveCompany } from "@/lib/seller-onboarding-checkout";
import { isSafeOnboardingDestination } from "@/lib/seller-onboarding-journey";
import { ARIFPAY_MAX_AMOUNT, type ArifpayItem } from "./schemas";
import { createArifpaySession } from "./client";

export class ArifpayOnboardingAmountLimitError extends HttpError {
  readonly code = "ARIFPAY_LIMIT_EXCEEDED";

  constructor(readonly amountEtb: number, readonly limitEtb = ARIFPAY_MAX_AMOUNT) {
    super(
      400,
      `This purchase costs ${amountEtb.toLocaleString("en-US")} ETB, which exceeds the ArifPay transaction limit of ${limitEtb.toLocaleString("en-US")} ETB.`,
    );
  }

  toJSON() {
    return {
      error: this.message,
      code: this.code,
      amountEtb: this.amountEtb,
      limitEtb: this.limitEtb,
    };
  }
}

type OnboardingCheckoutInput = {
  userId: string;
  email: string;
  phone?: string;
  businessCountryCode: string;
  planIds: string[];
  marketIds: string[];
  destination: string;
  baseUrl: string;
};

export async function unclaimedArifpayOnboardingResumePath(userId: string): Promise<string | null> {
  const paid = await prisma.arifpayPaymentIntent.findFirst({
    where: { userId, purpose: "SELLER_ONBOARDING", status: "SUCCEEDED", claimedAt: null, resolvedAt: null },
    orderBy: { paidAt: "desc" },
    select: { nonce: true, onboardingDestination: true, returnPath: true },
  });
  if (!paid) return null;
  const destination = paid.onboardingDestination ?? paid.returnPath;
  const [path, query = ""] = destination.split("#")[0].split("?");
  const search = new URLSearchParams(query);
  search.set("arifpay_nonce", paid.nonce);
  return `${path}?${search.toString()}`;
}

export async function createArifpaySellerOnboardingCheckout(input: OnboardingCheckoutInput) {
  if (!isSafeOnboardingDestination(input.destination)) fail(400, "Invalid seller onboarding destination.");
  if (await hasActiveCompany(input.userId)) {
    fail(409, "You already have a seller workspace. Buy packages from your seller dashboard.");
  }
  if (input.businessCountryCode.toUpperCase() !== "ET") {
    fail(403, "ArifPay is available only to businesses registered in Ethiopia.");
  }

  if (!input.planIds.length) {
    fail(400, "Select at least one package.");
  }

  const plans = await prisma.newPkgPlan.findMany({
    where: { id: { in: input.planIds }, isActive: true },
  });

  if (plans.length !== input.planIds.length) {
    fail(404, "One or more selected packages are no longer available.");
  }
  if (plans.some(plan => paymentChannel(plan) === "FREE")) fail(400, "Free packages do not require payment.");
  const covered = [...new Set(plans.flatMap(plan => plan.marketplaces))];
  if (!validateCoverage(covered, plans)) fail(400, "Selected packages must not cover the same marketplace twice.");

  const exchangeRate = await getServerExchangeRate();
  let totalEtb = 0;

  for (const plan of plans) {
    const raw = Number(plan.price);
    const planEtb = plan.currency.toUpperCase() === "USD" ? convertUsdToEtb(raw, exchangeRate) : raw;
    totalEtb += planEtb;
  }

  if (totalEtb > ARIFPAY_MAX_AMOUNT) {
    throw new ArifpayOnboardingAmountLimitError(totalEtb);
  }

  const amount = new Prisma.Decimal(totalEtb.toFixed(2));
  const nonce = `te-ob-${randomUUID()}`;

  const planSnapshot = plans.map((p) => ({
    id: p.id,
    name: p.name,
    price: Number(p.price),
    currency: p.currency,
    marketplaces: p.marketplaces,
    termMonths: p.termMonths,
    termDays: p.termDays,
    maxListings: p.maxListings,
    services: p.services,
  }));

  const reservation = await withScopedLock(`seller-onboarding:user:${input.userId}`, async tx => {
    await assertNoUnusedOnboardingPayment(tx, input.userId, input.email);
    const open = await settleOpenOnboardingPayments(tx, {
      userId: input.userId,
      planIds: plans.map(plan => plan.id),
      gateway: "ARIFPAY",
      amountEtb: amount.toString(),
    });
    if (open.resumeArifpay) return { resumed: open.resumeArifpay };
    return { intent: await tx.arifpayPaymentIntent.create({
      data: {
        nonce,
        userId: input.userId,
        purpose: "SELLER_ONBOARDING",
        newPkgPlanIds: plans.map(plan => plan.id),
        onboardingDestination: input.destination,
        onboardingPlanSnapshot: planSnapshot as unknown as Prisma.InputJsonValue,
        amount,
        currency: "ETB",
        returnPath: input.destination,
      },
    }) };
  });
  if ("resumed" in reservation && reservation.resumed) return reservation.resumed;
  const intent = reservation.intent!;

  const items: ArifpayItem[] = plans.map((p) => {
    const raw = Number(p.price);
    const priceEtb = p.currency.toUpperCase() === "USD" ? convertUsdToEtb(raw, exchangeRate) : raw;
    return {
      name: p.name,
      price: Number(priceEtb.toFixed(2)),
      quantity: 1,
      description: `TradeEthiopia Seller Package: ${p.name}`,
    };
  });

  const returnUrl = `${input.baseUrl}/api/payments/arifpay/return/${encodeURIComponent(nonce)}`;
  const notifyUrl = `${input.baseUrl}/api/payments/arifpay/webhook`;

  try {
    const session = await createArifpaySession({
      nonce,
      amount: amount.toNumber(),
      currency: "ETB",
      email: input.email,
      phone: input.phone,
      items,
      cancelUrl: returnUrl,
      errorUrl: returnUrl,
      notifyUrl,
      successUrl: returnUrl,
      paymentMethods: [],
    });

    await prisma.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "PENDING",
        sessionId: session.sessionId,
        checkoutUrl: session.paymentUrl,
      },
    });

    return {
      checkoutUrl: session.paymentUrl,
      nonce,
      sessionId: session.sessionId,
    };
  } catch (err) {
    await prisma.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "FAILED",
        failureReason: err instanceof Error ? err.message.slice(0, 500) : "Failed to create ArifPay session.",
      },
    });
    throw err;
  }
}

export async function getPaidArifpaySellerOnboardingCheckout(nonce: string, userId: string) {
  const intent = await prisma.arifpayPaymentIntent.findUnique({
    where: { nonce },
  });

  if (!intent || intent.userId !== userId || intent.purpose !== "SELLER_ONBOARDING") {
    return null;
  }

  const { reconcileArifpayPackagePayment } = await import("./package-payments");
  const verified = await reconcileArifpayPackagePayment(nonce);
  if (verified.status === "NEEDS_REVIEW") fail(409, "Your payment was received and is being reviewed by our team.");
  if (verified.status !== "SUCCEEDED") fail(402, "Payment has not been completed yet.");
  const plans = verified.onboardingPlanSnapshot as Array<{
    id: string; name: string; price: number; currency: string; marketplaces: string[];
    termMonths: number; termDays: number; maxListings: number; services: string[];
  }>;
  return { intent: verified, plans };
}

export async function claimArifpaySellerOnboardingCheckout(
  tx: Prisma.TransactionClient,
  input: {
    nonce: string;
    companyId: string;
    userId: string;
  },
) {
  const intent = await tx.arifpayPaymentIntent.findUnique({
    where: { nonce: input.nonce },
  });

  if (
    !intent ||
    intent.userId !== input.userId ||
    intent.purpose !== "SELLER_ONBOARDING" ||
    intent.status !== "SUCCEEDED" ||
    intent.claimedAt !== null
  ) {
    return fail(400, "Valid paid ArifPay onboarding checkout required.");
  }

  const snapshot = intent.onboardingPlanSnapshot as Array<{
    id: string; name: string; price: number; currency: string; marketplaces: string[];
    termMonths: number; termDays: number; maxListings: number; services: string[];
  }>;
  const requestKey = randomUUID();
  const selectedMarketplaces = [...new Set(snapshot.flatMap(plan => plan.marketplaces))];
  const now = new Date();
  const rows = [];
  for (const plan of snapshot) {
    rows.push(await tx.newPkgSubscription.create({
      data: {
        userId: input.userId,
        companyId: input.companyId,
        planId: plan.id,
        requestKey,
        selectedMarketplaces,
        planName: plan.name,
        marketplaces: plan.marketplaces,
        price: new Prisma.Decimal(plan.price),
        currency: plan.currency,
        termMonths: plan.termMonths,
        termDays: plan.termDays,
        maxListings: plan.maxListings,
        services: plan.services,
        paymentMethod: "ARIFPAY",
        checkoutSessionId: intent.sessionId,
        events: { create: { actorId: input.userId, action: "REQUEST", eventType: "CHECKOUT_STARTED", newStatus: "PENDING" } },
      },
    }));
  }
  for (const [index, row] of rows.entries()) {
    const suffix = rows.length === 1 ? "" : `:${index + 1}`;
    await activatePendingSubscription(tx, row, {
      actorId: "system:arifpay",
      paidAmount: Number(row.price),
      paidAt: intent.paidAt || now,
      paymentReference: `arifpay:${intent.providerReference || intent.nonce}${suffix}`,
      note: "Paid through ArifPay during seller onboarding.",
    }, now);
  }

  await tx.arifpayPaymentIntent.update({
    where: { id: intent.id },
    data: {
      claimedAt: new Date(),
      companyId: input.companyId,
    },
  });
  return { activated: rows.length, pendingReview: 0 };
}
