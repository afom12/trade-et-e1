import type { Prisma } from "@/app/generated/prisma/client";
import { convertEtbToUsd, convertUsdToEtb } from "@/lib/currency-formatting";
import { CHAPA_MAX_AMOUNT } from "@/lib/payments/chapa/schemas";

/**
 * Package purchase policy. One rule set decides, for every payment method
 * (Chapa, Stripe, bank transfer), what a company may buy:
 *
 * - NEW: nothing paid is active on the plan's marketplaces. Full price.
 * - UPGRADE: the plan includes everything in each overlapping active package
 *   and more (marketplaces, listings, services or a longer term). The unused
 *   value of those packages is credited and they end when the upgrade activates.
 * - RENEWAL: the same level as the active package, only in its last 14 days.
 *   Full price; the new term starts when the current one ends.
 * - Anything else is blocked, so a company never pays twice for what it has.
 *
 * Packages on different marketplaces are independent and can be held side by side.
 */

type Tx = Prisma.TransactionClient;

export const RENEWAL_WINDOW_DAYS = 14;
const DAY_MS = 86_400_000;
/** Smallest charges the gateways accept. */
const MIN_STRIPE_USD = 0.5;
const MIN_CHAPA_ETB = 1;

export type PurchaseKind = "NEW" | "UPGRADE" | "RENEWAL";

export type PurchaseBlockCode =
  | "ALREADY_ACTIVE"
  | "NOT_AN_UPGRADE"
  | "RENEWAL_SCHEDULED"
  | "CREDIT_COVERS_PRICE"
  | "FREE_WITH_PAID_ACCESS";

export type PlanTerms = {
  id: string;
  name: string;
  marketplaces: string[];
  services: string[];
  maxListings: number;
  termMonths: number;
  termDays: number;
  price: Prisma.Decimal | number | string;
  currency: string;
};

export type HeldPackage = {
  id: string;
  planId: string;
  planName: string;
  marketplaces: string[];
  services: string[];
  maxListings: number;
  termMonths: number;
  termDays: number;
  price: Prisma.Decimal | number | string;
  currency: string;
  paidAmount: Prisma.Decimal | number | string | null;
  startDate: Date | null;
  endDate: Date | null;
};

export type PurchaseQuote = {
  planId: string;
  kind: PurchaseKind;
  blocked: { code: PurchaseBlockCode; message: string; availableFrom?: string } | null;
  /** Active packages an upgrade ends, with the credit each one gives. */
  replaces: Array<{ id: string; planName: string; endDate: string | null; creditEtb: number }>;
  creditEtb: number;
  /** RENEWAL: the new term starts here. Otherwise it starts on payment. */
  startsAt: string | null;
  /** Catalog price of the plan. */
  listPrice: { amount: number; currency: string };
  /** What each gateway charges after any credit: Chapa in ETB, Stripe in USD. */
  amounts: { chapaEtb: number; stripeUsd: number; chapaAvailable: boolean } | null;
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const termLengthDays = (p: { termMonths: number; termDays: number }) => p.termDays > 0 ? p.termDays : p.termMonths * 30;
const includesAll = (outer: string[], inner: string[]) => inner.every(item => outer.includes(item));

/**
 * How `plan` compares with a package the company holds:
 * HIGHER = includes everything and adds something; SAME = identical level;
 * LOWER = missing something the held package has.
 */
export function comparePackageLevel(plan: Omit<PlanTerms, "id" | "name" | "price" | "currency">, held: Omit<HeldPackage, "id" | "planId" | "planName" | "price" | "currency" | "paidAmount" | "startDate" | "endDate">) {
  const covers =
    includesAll(plan.marketplaces, held.marketplaces) &&
    includesAll(plan.services, held.services) &&
    plan.maxListings >= held.maxListings;
  if (!covers) return "LOWER" as const;
  const better =
    plan.marketplaces.length > held.marketplaces.length ||
    plan.services.length > held.services.length ||
    plan.maxListings > held.maxListings ||
    termLengthDays(plan) > termLengthDays(held);
  return better ? ("HIGHER" as const) : ("SAME" as const);
}

/** Unused value of a held package in ETB, pro-rated by time left. Not-yet-started packages are fully unused. */
export function unusedCreditEtb(held: HeldPackage, now: Date, exchangeRate: number) {
  const paid = Number(held.paidAmount ?? held.price);
  if (!Number.isFinite(paid) || paid <= 0) return 0;
  let fraction = 0;
  if (held.startDate && held.startDate > now) fraction = 1;
  else if (held.startDate && held.endDate && held.endDate > now) {
    const total = held.endDate.getTime() - held.startDate.getTime();
    fraction = total > 0 ? Math.min(1, (held.endDate.getTime() - now.getTime()) / total) : 0;
  }
  const value = paid * fraction;
  return round2(held.currency.toUpperCase() === "USD" ? convertUsdToEtb(value, exchangeRate) : value);
}

/** Gateway amounts for a plan after deducting `creditEtb`. */
export function gatewayAmounts(plan: Pick<PlanTerms, "price" | "currency">, creditEtb: number, exchangeRate: number) {
  const price = Number(plan.price);
  const listEtb = plan.currency.toUpperCase() === "USD" ? convertUsdToEtb(price, exchangeRate) : price;
  // Same conversion as stripeChargeForPlan (kept local to avoid an import cycle).
  const listUsd = plan.currency.toUpperCase() === "ETB" ? convertEtbToUsd(price, exchangeRate) : price;
  const chapaEtb = round2(listEtb - creditEtb);
  const stripeUsd = round2(listUsd - creditEtb / exchangeRate);
  return {
    chapaEtb,
    stripeUsd,
    chapaAvailable: chapaEtb >= MIN_CHAPA_ETB && Math.round(chapaEtb * 100) <= Math.round(CHAPA_MAX_AMOUNT * 100),
  };
}

/**
 * Pure decision for one plan against the company's live paid packages that
 * overlap it (active now or scheduled to start). Callers load `held`.
 */
export function decidePurchase(plan: PlanTerms, held: HeldPackage[], now: Date, exchangeRate: number): PurchaseQuote {
  const price = Number(plan.price);
  const base = {
    planId: plan.id,
    listPrice: { amount: price, currency: plan.currency },
    replaces: [] as PurchaseQuote["replaces"],
    creditEtb: 0,
    startsAt: null as string | null,
  };
  const block = (kind: PurchaseKind, code: PurchaseBlockCode, message: string, availableFrom?: Date): PurchaseQuote => ({
    ...base,
    kind,
    blocked: { code, message, ...(availableFrom ? { availableFrom: availableFrom.toISOString() } : {}) },
    amounts: null,
  });

  const overlapping = held.filter(h => h.marketplaces.some(m => plan.marketplaces.includes(m)) && Number(h.price) > 0);
  if (price === 0) {
    return overlapping.length
      ? block("NEW", "FREE_WITH_PAID_ACCESS", "You already have paid access on these marketplaces.")
      : { ...base, kind: "NEW", blocked: null, amounts: null };
  }

  const current = overlapping.filter(h => !h.startDate || h.startDate <= now);
  const scheduled = overlapping.filter(h => h.startDate && h.startDate > now);
  if (current.length === 0 && scheduled.length === 0) {
    return { ...base, kind: "NEW", blocked: null, amounts: gatewayAmounts(plan, 0, exchangeRate) };
  }

  const levels = [...current, ...scheduled].map(h => ({ h, level: comparePackageLevel(plan, h) }));
  const lower = levels.find(l => l.level === "LOWER");
  if (lower) {
    return block(
      "UPGRADE",
      "NOT_AN_UPGRADE",
      `Your ${lower.h.planName} includes things this package doesn't. To change, choose a package that includes everything in ${lower.h.planName} and more.`,
    );
  }

  if (levels.some(l => l.level === "HIGHER")) {
    // Upgrade: end every overlapping package (current and scheduled) and credit its unused value.
    const replaces = levels.map(({ h }) => ({
      id: h.id,
      planName: h.planName,
      endDate: h.endDate?.toISOString() ?? null,
      creditEtb: unusedCreditEtb(h, now, exchangeRate),
    }));
    const creditEtb = round2(replaces.reduce((sum, r) => sum + r.creditEtb, 0));
    const amounts = gatewayAmounts(plan, creditEtb, exchangeRate);
    if (amounts.chapaEtb < MIN_CHAPA_ETB || amounts.stripeUsd < MIN_STRIPE_USD) {
      // Keep what the upgrade would replace: activation of an already-paid
      // upgrade still needs it even when the remaining price is negligible.
      return {
        ...block("UPGRADE", "CREDIT_COVERS_PRICE", "The unused value of your current package covers this upgrade. Contact our sales desk to switch."),
        replaces,
        creditEtb,
      };
    }
    return { ...base, kind: "UPGRADE", blocked: null, replaces, creditEtb, amounts };
  }

  // Same level as what the company holds: only a renewal, and only near the end.
  if (scheduled.length) {
    return block("RENEWAL", "RENEWAL_SCHEDULED", "A renewal for this package is already paid and scheduled.");
  }
  const latestEnd = current.reduce<Date | null>(
    (latest, h) => (h.endDate === null ? latest : !latest || h.endDate > latest ? h.endDate : latest),
    null,
  );
  if (!latestEnd || current.some(h => h.endDate === null)) {
    return block("RENEWAL", "ALREADY_ACTIVE", "You already have this package, and it doesn't expire.");
  }
  const opensAt = new Date(latestEnd.getTime() - RENEWAL_WINDOW_DAYS * DAY_MS);
  if (now < opensAt) {
    return block(
      "RENEWAL",
      "ALREADY_ACTIVE",
      `You already have this package until ${latestEnd.toLocaleDateString("en-US", { dateStyle: "medium" })}. You can renew it from ${opensAt.toLocaleDateString("en-US", { dateStyle: "medium" })}, or upgrade to a higher package now.`,
      opensAt,
    );
  }
  return {
    ...base,
    kind: "RENEWAL",
    blocked: null,
    startsAt: latestEnd.toISOString(),
    amounts: gatewayAmounts(plan, 0, exchangeRate),
  };
}

/** Live paid packages (active now or scheduled) that overlap `marketplaces`. */
export async function loadHeldPackages(db: Tx | Prisma.DefaultPrismaClient, companyId: string, marketplaces: string[], now: Date): Promise<HeldPackage[]> {
  return db.newPkgSubscription.findMany({
    where: {
      companyId,
      status: "ACTIVE",
      marketplaces: { hasSome: marketplaces },
      OR: [{ endDate: null }, { endDate: { gt: now } }],
    },
    select: {
      id: true, planId: true, planName: true, marketplaces: true, services: true, maxListings: true,
      termMonths: true, termDays: true, price: true, currency: true, paidAmount: true, startDate: true, endDate: true,
    },
  });
}

export async function quotePurchase(
  db: Tx | Prisma.DefaultPrismaClient,
  input: { companyId: string; plan: PlanTerms; now: Date; exchangeRate: number },
): Promise<PurchaseQuote> {
  const held = await loadHeldPackages(db, input.companyId, input.plan.marketplaces, input.now);
  return decidePurchase(input.plan, held, input.now, input.exchangeRate);
}

/**
 * Fields stored with a payment so activation applies exactly what was quoted
 * and paid. The credit is recorded in the payment's currency.
 */
export function purchaseFields(quote: PurchaseQuote, chargeCurrency: string, exchangeRate: number) {
  const usd = chargeCurrency.toUpperCase() === "USD";
  return {
    purchaseKind: quote.kind,
    replacesSubscriptionIds: quote.replaces.map(r => r.id),
    scheduledStartAt: quote.startsAt ? new Date(quote.startsAt) : null,
    upgradeCredit: quote.creditEtb > 0 ? (usd ? round2(quote.creditEtb / exchangeRate) : quote.creditEtb) : null,
  };
}

/** Amount to charge in `chargeCurrency` for a quote (after any upgrade credit). */
export function quotedCharge(quote: PurchaseQuote, chargeCurrency: string) {
  if (!quote.amounts) return Number(quote.listPrice.amount);
  return chargeCurrency.toUpperCase() === "USD" ? quote.amounts.stripeUsd : quote.amounts.chapaEtb;
}
