import { reconcileOpenChapaPayments } from "@/lib/payments/chapa/package-payments";
import { randomUUID } from "node:crypto";
import { Prisma, type PackageTrack } from "@/app/generated/prisma/client";
import { convertUsdToEtb } from "@/lib/currency-formatting";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { HttpError, fail } from "@/lib/new-pkgcontroller/errors";
import { withCompanyLock } from "@/lib/new-pkgcontroller/locking";
import { paymentChannel } from "@/lib/new-pkgcontroller/policy";
import { assertCompanyCountryAllowsPurchase, assertCountryAllowsPurchase } from "@/lib/new-pkgcontroller/country-policy";
import prisma from "@/lib/prisma";
import { isValidSellerPackageUpgrade } from "@/lib/seller-package-upgrade";
import { initializeChapaTransaction } from "./client";
import { settleOpenLegacyPayments } from "@/lib/legacy-package-payment-guard";
import { settleOpenPayments } from "@/lib/new-pkgcontroller/open-payments";
import { decidePurchase, loadHeldPackages, type PurchaseQuote } from "@/lib/new-pkgcontroller/purchase-policy";
import { CHAPA_MAX_AMOUNT, CHAPA_MAX_EMAIL_LENGTH } from "./schemas";

/** Chapa's documented single-transaction maximum: 9,999,999.99 ETB. */
export const CHAPA_MAX_AMOUNT_ETB = CHAPA_MAX_AMOUNT;
export const CHAPA_LIMIT_ERROR_CODE = "CHAPA_LIMIT_EXCEEDED";

/**
 * The purchase is above Chapa's single-transaction cap. Carries the priced
 * amount so the client can offer another supported payment method without
 * parsing the message.
 */
export class ChapaAmountLimitError extends HttpError {
  readonly code = CHAPA_LIMIT_ERROR_CODE;
  readonly limitEtb = CHAPA_MAX_AMOUNT_ETB;

  constructor(readonly amountEtb: number) {
    super(
      400,
      `This purchase costs ${amountEtb.toLocaleString("en-US")} ETB, which exceeds the Chapa transaction limit of ${CHAPA_MAX_AMOUNT_ETB.toLocaleString("en-US")} ETB. Choose card payment or contact support for help.`,
    );
  }

  toJSON() {
    return { error: this.message, code: this.code, amountEtb: this.amountEtb, limitEtb: this.limitEtb };
  }
}

export function assertWithinChapaLimit(amountEtb: number) {
  // Compare in cents so 10,000,000.00 is rejected while 9,999,999.99 is allowed.
  if (Math.round(amountEtb * 100) > Math.round(CHAPA_MAX_AMOUNT_ETB * 100)) throw new ChapaAmountLimitError(amountEtb);
}

export const CHAPA_EMAIL_ERROR_CODE = "CHAPA_EMAIL_UNSUPPORTED";

/** Chapa rejects customer emails over 50 characters. */
export class ChapaEmailError extends HttpError {
  readonly code = CHAPA_EMAIL_ERROR_CODE;

  constructor() {
    super(
      400,
      `Chapa only accepts email addresses up to ${CHAPA_MAX_EMAIL_LENGTH} characters, and yours is longer. Pay by card, or update your account email and try again.`,
    );
  }

  toJSON() {
    return { error: this.message, code: this.code };
  }
}

/** First candidate email Chapa will accept (account email, then company email). */
export function chapaCustomerEmail(candidates: Array<string | null | undefined>): string {
  const email = candidates
    .map(candidate => candidate?.trim())
    .find(candidate => candidate && candidate.length <= CHAPA_MAX_EMAIL_LENGTH && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate));
  if (!email) throw new ChapaEmailError();
  return email;
}

type PackageCheckoutInput = {
  userId: string;
  email: string;
  name?: string | null;
  companyId: string;
  packageId: string;
  returnPath: string;
  baseUrl: string;
};

type Purchase = {
  packageId: string | null;
  newPkgPlanIds: string[];
  name: string;
  /** Legacy packages are priced here; Package Manager plans are priced in the lock. */
  amount: Prisma.Decimal | null;
  /** Legacy packages only: one open payment per company and track. */
  track?: PackageTrack;
  plan: Awaited<ReturnType<typeof prisma.newPkgPlan.findFirst>>;
};

/** Stored on the intent so fulfilment applies exactly what was quoted and paid. */
export type ChapaPurchaseQuote = {
  kind: PurchaseQuote["kind"];
  replaces: string[];
  creditEtb: number;
  startsAt: string | null;
};

/**
 * Starts (or resumes) a Chapa checkout for one seller package. The caller has
 * already confirmed the user manages the company. Runs under the company lock
 * so double submits and parallel tabs cannot open duplicate payments.
 */
export async function createChapaPackageCheckout(input: PackageCheckoutInput) {
  // An open checkout already paid at Chapa is settled first, so it is never
  // resumed ("already paid" at Chapa) or paid for again.
  await reconcileOpenChapaPayments(input.companyId);
  const purchase = await resolvePurchase(input.companyId, input.packageId);
  const company = await prisma.company.findUnique({ where: { id: input.companyId }, select: { email: true, countryCode: true } });
  if (!company) fail(404, "Company not found.");
  assertCountryAllowsPurchase(company!.countryCode, {
    marketplaces: purchase.plan ? purchase.plan.marketplaces : purchase.track === "LOCAL_B2B" ? ["LOCAL_B2B"] : [],
    gateway: "CHAPA",
  });
  const email = chapaCustomerEmail([input.email, company?.email]);

  const reservation = await withCompanyLock(input.companyId, async (tx) => {
    // Again under the lock: the business country may have changed since the check above.
    await assertCompanyCountryAllowsPurchase(tx, input.companyId, {
      marketplaces: purchase.plan ? purchase.plan.marketplaces : purchase.track === "LOCAL_B2B" ? ["LOCAL_B2B"] : [],
      gateway: "CHAPA",
    });
    if (purchase.plan) return reservePlanCheckout(tx, input, purchase.plan);
    // Legacy catalog: one open payment per company and track, across gateways.
    const open = await settleOpenLegacyPayments(tx, {
      companyId: input.companyId,
      packageId: purchase.packageId!,
      track: purchase.track!,
      gateway: "CHAPA",
      amountEtb: purchase.amount!.toString(),
    });
    if (open.resumeChapa) {
      return { reused: true as const, ...open.resumeChapa };
    }

    const intent = await tx.chapaPaymentIntent.create({
      data: {
        transactionReference: `te-${randomUUID()}`,
        userId: input.userId,
        companyId: input.companyId,
        packageId: purchase.packageId,
        newPkgPlanIds: purchase.newPkgPlanIds,
        amount: purchase.amount!,
        currency: "ETB",
        returnPath: input.returnPath,
      },
    });
    return { reused: false as const, intent };
  });

  if (reservation.reused) {
    return { checkoutUrl: reservation.checkoutUrl, transactionReference: reservation.transactionReference };
  }

  const { intent } = reservation;
  const names = (input.name || "TradeEthiopia Customer").trim().split(/\s+/);
  try {
    const checkout = await initializeChapaTransaction({
      amount: intent.amount.toNumber(),
      currency: "ETB",
      email,
      firstName: names[0] || "Customer",
      lastName: names.slice(1).join(" ") || "Customer",
      title: "TradeEthiopia",
      description: purchase.name,
      returnPath: input.returnPath,
      transactionReference: intent.transactionReference,
      callbackUrl: `${input.baseUrl}/api/payments/chapa/callback`,
      // Keep Chapa's return URL free of query separators. Some hosted-checkout
      // responses HTML-encode `&` as `&amp;`, which makes the browser lose every
      // return parameter after the first one. Our return route rebuilds the
      // final in-app URL from the stored, server-validated intent.
      returnUrl: `${input.baseUrl}/api/payments/chapa/return/${encodeURIComponent(intent.transactionReference)}`,
    });
    await prisma.chapaPaymentIntent.update({
      where: { id: intent.id },
      data: { status: "PENDING", checkoutUrl: checkout.checkoutUrl },
    });
    return { checkoutUrl: checkout.checkoutUrl, transactionReference: intent.transactionReference };
  } catch (error) {
    await prisma.chapaPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "FAILED",
        failureReason: error instanceof Error ? error.message.slice(0, 500) : "Chapa checkout initialization failed.",
      },
    });
    throw error;
  }
}

/** Loads the package, checks it can be bought now, and prices it in ETB server-side. */
async function resolvePurchase(companyId: string, packageId: string): Promise<Purchase> {
  const exchangeRate = await getServerExchangeRate();
  const legacyPackage = await prisma.servicePackage.findFirst({
    where: { id: packageId, isActive: true, audience: "SELLER" },
  });

  if (legacyPackage) {
    const active = await prisma.userSubscription.findFirst({
      where: {
        companyId,
        status: "ACTIVE",
        endDate: { gte: new Date() },
        requestsRemaining: { gt: 0 },
        package: { track: legacyPackage.track },
      },
      include: { package: true },
    });
    if (active && !isValidSellerPackageUpgrade(active.package, legacyPackage)) {
      fail(409, active.packageId === legacyPackage.id ? "This package is already active." : "Choose an eligible package upgrade.");
    }
    return {
      packageId: legacyPackage.id,
      newPkgPlanIds: [],
      name: legacyPackage.name,
      track: legacyPackage.track,
      amount: toEtb(legacyPackage.price, legacyPackage.currency, exchangeRate),
      plan: null,
    };
  }

  const plan = await prisma.newPkgPlan.findFirst({ where: { id: packageId, isActive: true } });
  if (!plan) return fail(404, "Selected package is not available.");
  if (paymentChannel(plan) === "FREE") {
    fail(400, "Free packages do not require a payment checkout.");
  }
  return { packageId: null, newPkgPlanIds: [plan.id], name: plan.name, amount: null, plan };
}

/**
 * Package Manager plan: applies the purchase policy (upgrade credit, renewal,
 * or refusal) and the one-open-payment rule inside the company lock, then
 * resumes the identical open Chapa checkout or reserves a new one.
 */
async function reservePlanCheckout(
  tx: Prisma.TransactionClient,
  input: PackageCheckoutInput,
  plan: NonNullable<Purchase["plan"]>,
) {
  const now = new Date();
  const exchangeRate = await getServerExchangeRate();
  const quote = decidePurchase(plan, await loadHeldPackages(tx, input.companyId, plan.marketplaces, now), now, exchangeRate);
  if (quote.blocked) fail(409, quote.blocked.message);
  const amountEtb = quote.amounts!.chapaEtb;
  if (!Number.isFinite(amountEtb) || amountEtb <= 0) fail(400, "Package price is invalid.");
  assertWithinChapaLimit(amountEtb);
  const amount = new Prisma.Decimal(amountEtb.toFixed(2));

  const open = await settleOpenPayments(tx, {
    companyId: input.companyId,
    marketplaces: plan.marketplaces,
    planIds: [plan.id],
    gateway: "CHAPA",
    amount: amount.toString(),
    actorId: input.userId,
  });
  if (open.resumeChapa) {
    return { reused: true as const, ...open.resumeChapa };
  }
  if (await tx.newPkgSubscription.findFirst({
    where: { companyId: input.companyId, status: "PENDING", marketplaces: { hasSome: plan.marketplaces } },
  })) {
    fail(409, "An overlapping package request is already pending admin approval.");
  }

  const purchaseQuote: ChapaPurchaseQuote = {
    kind: quote.kind,
    replaces: quote.replaces.map(r => r.id),
    creditEtb: quote.creditEtb,
    startsAt: quote.startsAt,
  };
  const intent = await tx.chapaPaymentIntent.create({
    data: {
      transactionReference: `te-${randomUUID()}`,
      userId: input.userId,
      companyId: input.companyId,
      packageId: null,
      newPkgPlanIds: [plan.id],
      amount,
      currency: "ETB",
      returnPath: input.returnPath,
      purchaseQuote,
    },
  });
  return { reused: false as const, intent };
}

function toEtb(price: Prisma.Decimal | number, currency: string, exchangeRate: number) {
  const raw = Number(price);
  const amountEtb = currency.toUpperCase() === "USD" ? convertUsdToEtb(raw, exchangeRate) : raw;
  if (!Number.isFinite(amountEtb) || amountEtb <= 0) fail(400, "Package price is invalid.");
  assertWithinChapaLimit(amountEtb);
  return new Prisma.Decimal(amountEtb.toFixed(2));
}
