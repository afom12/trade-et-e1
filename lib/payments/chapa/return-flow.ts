import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { closeOpenChapaCheckout } from "@/lib/new-pkgcontroller/open-payments";
import { reconcileChapaPackagePayment } from "./package-payments";
import { chapaReceiptPath } from "./return-search";

export { chapaReceiptPath, referenceFromReturnUrl } from "./return-search";

/** Payment step of the "become a seller" journey, shown again after a cancel. */
const ONBOARDING_RETRY_PATH = "/seller-package-checkout?status=cancelled";
// Matches the receipt's "unpaid" state, so the two never redirect to each other.
const UNPAID = new Set(["CANCELLED", "FAILED", "EXPIRED", "REFUNDED"]);

/**
 * The payer is back from Chapa's page. For the payer's own checkout, ask Chapa
 * what happened: a paid one is settled, and an unpaid one is closed so the
 * next attempt opens a fresh checkout instead of Chapa's "cancelled" page.
 * Best effort: the destination page re-checks, and a late payment still settles.
 */
async function settleReturnedCheckout(req: NextRequest, intent: { id: string; userId: string; createdAt: Date }, reference: string) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (session?.user?.id !== intent.userId) return null;
    const settled = await reconcileChapaPackagePayment(reference);
    if (settled.status !== "CREATED" && settled.status !== "PENDING") return settled.status;
    const closed = await prisma.$transaction(tx => closeOpenChapaCheckout(
      tx,
      { id: intent.id, reference, createdAt: intent.createdAt },
      "The payer left Chapa without paying.",
      new Date(),
      { payerLeft: true },
    ));
    return closed ? "CANCELLED" : settled.status;
  } catch (error) {
    console.warn(`Chapa return for ${reference} could not be settled yet:`, error);
    return null;
  }
}

/**
 * Where the payer goes after Chapa: the receipt page when paid (or not known
 * yet, where it keeps confirming), or back to the payment step when not paid.
 * Nothing here grants access; the receipt and business-details pages re-check.
 */
export async function chapaReturnDestination(req: NextRequest, reference: string): Promise<string> {
  const intent = await prisma.chapaPaymentIntent.findUnique({
    where: { transactionReference: reference },
    select: { id: true, userId: true, createdAt: true, status: true, purpose: true, returnPath: true },
  });
  if (!intent) return "/packages?payment=invalid";

  // Chapa unreachable: fall back to the last known status, so an unpaid
  // payment never bounces between the receipt and this route.
  const status = (await settleReturnedCheckout(req, intent, reference)) ?? intent.status;
  if (!UNPAID.has(status)) return chapaReceiptPath(reference);

  if (intent.purpose === "SELLER_ONBOARDING") return ONBOARDING_RETRY_PATH;
  // Package purchase not paid: back to where it started, saying so plainly.
  const destination = new URL(intent.returnPath, "https://tradeethiopia.invalid");
  destination.searchParams.set("payment", "cancelled");
  destination.searchParams.set("payment_provider", "chapa");
  return `${destination.pathname}${destination.search}`;
}
