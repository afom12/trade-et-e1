import { randomUUID } from "node:crypto";
import { Prisma, type PackageTrack } from "@/app/generated/prisma/client";
import { convertUsdToEtb } from "@/lib/currency-formatting";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { HttpError, fail } from "@/lib/new-pkgcontroller/errors";
import { withCompanyLock } from "@/lib/new-pkgcontroller/locking";
import { assertCompanyCountryAllowsPurchase, assertCountryAllowsPurchase } from "@/lib/new-pkgcontroller/country-policy";
import prisma from "@/lib/prisma";
import { settleOpenPayments } from "@/lib/new-pkgcontroller/open-payments";
import { decidePurchase, loadHeldPackages, type PurchaseQuote } from "@/lib/new-pkgcontroller/purchase-policy";
import { ARIFPAY_MAX_AMOUNT, type ArifpayItem } from "./schemas";
import { createArifpaySession } from "./client";
import { reconcileOpenArifpayPayments } from "./package-payments";

export const ARIFPAY_MAX_AMOUNT_ETB = ARIFPAY_MAX_AMOUNT;
export const ARIFPAY_LIMIT_ERROR_CODE = "ARIFPAY_LIMIT_EXCEEDED";

export class ArifpayAmountLimitError extends HttpError {
  readonly code = ARIFPAY_LIMIT_ERROR_CODE;

  constructor(readonly amountEtb: number, readonly limitEtb = ARIFPAY_MAX_AMOUNT_ETB) {
    super(
      400,
      `This purchase costs ${amountEtb.toLocaleString("en-US")} ETB, which exceeds the ArifPay transaction limit of ${limitEtb.toLocaleString("en-US")} ETB. Please pay by card or bank transfer.`,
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

function assertWithinArifpayLimit(amountEtb: number) {
  if (Math.round(amountEtb * 100) > Math.round(ARIFPAY_MAX_AMOUNT_ETB * 100)) {
    throw new ArifpayAmountLimitError(amountEtb);
  }
}

type PackageCheckoutInput = {
  userId: string;
  email: string;
  phone?: string;
  companyId: string;
  packageId: string;
  returnPath: string;
  baseUrl: string;
};

type Purchase = {
  packageId: string | null;
  newPkgPlanIds: string[];
  name: string;
  amount: Prisma.Decimal | null;
  track?: PackageTrack;
  plan: Awaited<ReturnType<typeof prisma.newPkgPlan.findFirst>>;
};

export type ArifpayPurchaseQuote = {
  kind: PurchaseQuote["kind"];
  replaces: string[];
  creditEtb: number;
  startsAt: string | null;
};

export async function createArifpayPackageCheckout(input: PackageCheckoutInput) {
  await reconcileOpenArifpayPayments(input.companyId);
  const purchase = await resolvePurchase(input.companyId, input.packageId);
  const company = await prisma.company.findUnique({
    where: { id: input.companyId },
    select: { email: true, countryCode: true, phone: true },
  });
  if (!company) fail(404, "Company not found.");

  assertCountryAllowsPurchase(company!.countryCode, {
    marketplaces: purchase.plan ? purchase.plan.marketplaces : purchase.track === "LOCAL_B2B" ? ["LOCAL_B2B"] : [],
    gateway: "ARIFPAY",
  });

  const reservation = await withCompanyLock(input.companyId, async (tx) => {
    await assertCompanyCountryAllowsPurchase(tx, input.companyId, {
      marketplaces: purchase.plan ? purchase.plan.marketplaces : purchase.track === "LOCAL_B2B" ? ["LOCAL_B2B"] : [],
      gateway: "ARIFPAY",
    });

    if (purchase.plan) {
      return reservePlanCheckout(tx, input, purchase.plan);
    }

    const intent = await tx.arifpayPaymentIntent.create({
      data: {
        nonce: `te-${randomUUID()}`,
        userId: input.userId,
        companyId: input.companyId,
        packageId: purchase.packageId,
        newPkgPlanIds: purchase.newPkgPlanIds,
        amount: purchase.amount!,
        currency: "ETB",
        returnPath: input.returnPath,
      },
    });
    return { intent };
  });

  const { intent } = reservation;
  const items: ArifpayItem[] = [
    {
      name: purchase.name,
      price: intent.amount.toNumber(),
      quantity: 1,
      description: `TradeEthiopia subscription: ${purchase.name}`,
    },
  ];

  const returnUrl = `${input.baseUrl}/api/payments/arifpay/return/${encodeURIComponent(intent.nonce)}`;
  const notifyUrl = `${input.baseUrl}/api/payments/arifpay/webhook`;

  try {
    const session = await createArifpaySession({
      nonce: intent.nonce,
      amount: intent.amount.toNumber(),
      currency: "ETB",
      email: input.email,
      phone: input.phone || company!.phone || undefined,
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
      nonce: intent.nonce,
      sessionId: session.sessionId,
    };
  } catch (error) {
    await prisma.arifpayPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "FAILED",
        failureReason: error instanceof Error ? error.message.slice(0, 500) : "ArifPay session initialization failed.",
      },
    });
    throw error;
  }
}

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
  assertWithinArifpayLimit(amountEtb);
  const amount = new Prisma.Decimal(amountEtb.toFixed(2));

  await settleOpenPayments(tx, {
    companyId: input.companyId,
    marketplaces: plan.marketplaces,
    planIds: [plan.id],
    gateway: "ARIFPAY",
    amount: amount.toString(),
    actorId: input.userId,
  });

  const purchaseQuote: ArifpayPurchaseQuote = {
    kind: quote.kind,
    replaces: quote.replaces.map((r) => r.id),
    creditEtb: quote.creditEtb,
    startsAt: quote.startsAt,
  };

  const intent = await tx.arifpayPaymentIntent.create({
    data: {
      nonce: `te-${randomUUID()}`,
      userId: input.userId,
      companyId: input.companyId,
      packageId: null,
      newPkgPlanIds: [plan.id],
      amount,
      currency: "ETB",
      returnPath: input.returnPath,
      purchaseQuote: purchaseQuote as unknown as Prisma.InputJsonValue,
    },
  });

  return { intent };
}

async function resolvePurchase(companyId: string, packageId: string): Promise<Purchase> {
  const exchangeRate = await getServerExchangeRate();
  const legacyPackage = await prisma.servicePackage.findFirst({
    where: { id: packageId, isActive: true },
  });

  if (legacyPackage) {
    const raw = Number(legacyPackage.price);
    const amountEtb = legacyPackage.currency.toUpperCase() === "USD" ? convertUsdToEtb(raw, exchangeRate) : raw;
    if (!Number.isFinite(amountEtb) || amountEtb <= 0) fail(400, "Package price is invalid.");
    assertWithinArifpayLimit(amountEtb);
    return {
      packageId: legacyPackage.id,
      newPkgPlanIds: [],
      name: legacyPackage.name,
      amount: new Prisma.Decimal(amountEtb.toFixed(2)),
      track: legacyPackage.track,
      plan: null,
    };
  }

  const plan = await prisma.newPkgPlan.findFirst({
    where: { id: packageId, isActive: true },
  });
  if (!plan) return fail(404, "Package not found.");

  return {
    packageId: null,
    newPkgPlanIds: [plan.id],
    name: plan.name,
    amount: null,
    plan,
  };
}
