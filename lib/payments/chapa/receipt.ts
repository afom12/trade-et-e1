import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireCompanyManager } from "@/lib/company-membership";
import { formatMarketplaceLabel, formatTerm } from "@/lib/seller-package-cart";
import { reconcileChapaPackagePayment } from "./package-payments";
import { onboardingResumePath } from "./seller-onboarding";

export type ChapaReceipt = {
  /** paid: done; review: received, an operator confirms it; pending: still confirming; unpaid: not paid. */
  state: "paid" | "review" | "pending" | "unpaid";
  reference: string;
  providerReference: string | null;
  amount: number;
  currency: string;
  paidAt: Date | null;
  items: Array<{ name: string; detail: string }>;
  next: { label: string; href: string };
};

const snapshotSchema = z.array(z.object({
  name: z.string(),
  marketplaces: z.array(z.string()),
  termMonths: z.number(),
  termDays: z.number(),
  maxListings: z.number(),
})).catch([]);

const STATE: Record<string, ChapaReceipt["state"]> = {
  SUCCEEDED: "paid",
  NEEDS_REVIEW: "review",
  CREATED: "pending",
  PENDING: "pending",
};

function itemDetail(plan: { marketplaces: string[]; termMonths: number; termDays: number; maxListings: number }) {
  return [
    plan.marketplaces.map(formatMarketplaceLabel).join(", "),
    formatTerm(plan.termMonths, plan.termDays),
    plan.maxListings ? `${plan.maxListings} listings` : null,
  ].filter(Boolean).join(" · ");
}

const safePath = (path: string) => (path.startsWith("/") && !path.startsWith("//") ? path : null);

/**
 * Receipt for a Chapa payment, for the payer (or a manager of the company it
 * was for). A payment still open is checked with Chapa first. Null when the
 * payment does not exist or belongs to someone else.
 */
export async function loadChapaReceipt(reference: string, userId: string): Promise<ChapaReceipt | null> {
  let intent = await prisma.chapaPaymentIntent.findUnique({ where: { transactionReference: reference } });
  if (!intent) return null;
  const allowed = intent.userId === userId || Boolean(intent.companyId && await requireCompanyManager(userId, intent.companyId));
  if (!allowed) return null;
  if (intent.status === "CREATED" || intent.status === "PENDING") {
    intent = await reconcileChapaPackagePayment(reference).catch(() => intent!);
  }

  let items: ChapaReceipt["items"];
  let next: ChapaReceipt["next"];
  if (intent.purpose === "SELLER_ONBOARDING") {
    items = snapshotSchema.parse(intent.onboardingPlanSnapshot).map(plan => ({ name: plan.name, detail: itemDetail(plan) }));
    // Business details come next unless this payment already set up the workspace.
    next = intent.claimedAt
      ? { label: "Open your seller dashboard", href: "/mydashboard/seller" }
      : { label: "Add your business details", href: onboardingResumePath(intent.onboardingDestination ?? intent.returnPath, reference) };
  } else {
    const plans = intent.newPkgPlanIds.length
      ? await prisma.newPkgPlan.findMany({ where: { id: { in: intent.newPkgPlanIds } } })
      : [];
    const legacy = !plans.length && intent.packageId
      ? await prisma.servicePackage.findUnique({ where: { id: intent.packageId }, select: { name: true } })
      : null;
    items = plans.length
      ? plans.map(plan => ({ name: plan.name, detail: itemDetail(plan) }))
      : legacy ? [{ name: legacy.name, detail: "Seller package" }] : [];
    next = { label: "Continue to your packages", href: safePath(intent.returnPath) ?? "/mydashboard/seller/packages" };
  }

  return {
    state: STATE[intent.status] ?? "unpaid",
    reference: intent.transactionReference,
    providerReference: intent.providerReference,
    amount: Number(intent.amount),
    currency: intent.currency,
    paidAt: intent.paidAt,
    items,
    next,
  };
}
