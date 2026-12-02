import type { Prisma, PackageTrack } from "@/app/generated/prisma/client";
import { getStripe } from "@/lib/stripe";
import { cancelChapaTransaction } from "@/lib/payments/chapa/client";
import { OpenPaymentError } from "@/lib/new-pkgcontroller/open-payments";

/**
 * One payable checkout per company and track for the legacy seller catalog
 * (service_packages, sold on the public /packages page). Same rule as the
 * Package Manager guard: resume the identical checkout on the same gateway,
 * close any other (Stripe session expired, Chapa transaction cancelled), and
 * refuse while a request awaiting payment confirmation is pending.
 * Must run inside the company lock (withCompanyLock).
 */

type Tx = Prisma.TransactionClient;
const PACKAGE_PURCHASE_FLOW = "PACKAGE_PURCHASE";

export async function settleOpenLegacyPayments(
  tx: Tx,
  input: { companyId: string; packageId: string; track: PackageTrack; gateway: "CHAPA" | "STRIPE"; amountEtb?: string },
): Promise<{ resumeChapa?: { checkoutUrl: string; transactionReference: string }; resumeStripeUrl?: string }> {
  const result: { resumeChapa?: { checkoutUrl: string; transactionReference: string }; resumeStripeUrl?: string } = {};

  const pending = await tx.userSubscription.findFirst({
    where: { companyId: input.companyId, status: "PENDING", package: { track: input.track, audience: "SELLER" } },
    select: { package: { select: { name: true } } },
  });
  if (pending) {
    throw new OpenPaymentError(
      "BANK_TRANSFER_PENDING",
      `Your request for ${pending.package.name} is still pending. Complete or resolve it before paying for another package.`,
    );
  }

  const intents = await tx.chapaPaymentIntent.findMany({
    where: {
      companyId: input.companyId,
      purpose: "PACKAGE_PURCHASE",
      packageId: { not: null },
      status: { in: ["CREATED", "PENDING"] },
      package: { track: input.track },
    },
  });
  for (const intent of intents) {
    if (!intent.checkoutUrl) {
      if (Date.now() - intent.createdAt.getTime() < 60_000) {
        throw new OpenPaymentError("PAYMENT_IN_PROGRESS", "A Chapa checkout is already being started. Please wait a moment.");
      }
      await tx.chapaPaymentIntent.updateMany({
        where: { id: intent.id, status: "CREATED", checkoutUrl: null },
        data: { status: "FAILED", failureReason: "Checkout was never opened at Chapa." },
      });
      continue;
    }
    if (input.gateway === "CHAPA" && intent.packageId === input.packageId && (!input.amountEtb || intent.amount.toString() === input.amountEtb)) {
      result.resumeChapa = { checkoutUrl: intent.checkoutUrl, transactionReference: intent.transactionReference };
      continue;
    }
    if (!(await cancelChapaTransaction(intent.transactionReference).catch(() => false))) {
      throw new OpenPaymentError(
        "PAYMENT_IN_PROGRESS",
        "An earlier Chapa payment for a package on this track is still open. Finish it, or try again in a few minutes.",
      );
    }
    await tx.chapaPaymentIntent.updateMany({
      where: { id: intent.id, status: { in: ["CREATED", "PENDING"] } },
      data: { status: "CANCELLED", providerCancelledAt: new Date(), failureReason: "Replaced by a new checkout." },
    });
  }

  let sessions: Awaited<ReturnType<ReturnType<typeof getStripe>["checkout"]["sessions"]["list"]>>["data"] = [];
  try {
    sessions = (await getStripe().checkout.sessions.list({ limit: 100 })).data.filter(session =>
      session.status === "open" &&
      session.metadata?.flow === PACKAGE_PURCHASE_FLOW &&
      session.metadata?.companyId === input.companyId,
    );
  } catch (error) {
    console.warn("[legacy-payment-guard] Stripe sessions could not be listed:", error instanceof Error ? error.message : error);
  }
  if (sessions.length) {
    const packages = await tx.servicePackage.findMany({
      where: { id: { in: sessions.map(s => s.metadata?.packageId ?? "") } },
      select: { id: true, track: true },
    });
    const trackOf = new Map(packages.map(p => [p.id, p.track]));
    for (const session of sessions) {
      if (trackOf.get(session.metadata?.packageId ?? "") !== input.track) continue;
      if (input.gateway === "STRIPE" && session.metadata?.packageId === input.packageId && session.url && !result.resumeStripeUrl) {
        result.resumeStripeUrl = session.url;
        continue;
      }
      await getStripe().checkout.sessions.expire(session.id);
    }
  }
  return result;
}
