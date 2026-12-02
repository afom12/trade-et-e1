import { reconcileOpenChapaPayments } from "@/lib/payments/chapa/package-payments";
import { reconcileOpenArifpayPayments } from "@/lib/payments/arifpay/package-payments";
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyManager, requireCompanyMember } from "@/lib/company-membership";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { notifyAdmins } from "@/features/notifications/server/notify";
import { HttpError } from "./errors";
import { withCompanyLock } from "./locking";
import { cancelOpenPayment, listOpenPayments, OpenPaymentError } from "./open-payments";
import { decidePurchase, loadHeldPackages } from "./purchase-policy";
import { reconcileNewPkgCheckouts } from "./stripe-checkout";
import { PACKAGE_MANAGER_REQUESTS_LINK } from "./request-notifications";
import { scopeCompanyPlans } from "./country-policy";

/** A Chapa payment checked this recently is not re-asked when quotes load. */
const QUOTE_RECHECK_MS = 15_000;

function errorResponse(error: unknown) {
  if (error instanceof OpenPaymentError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  console.error("Package purchase API failed:", error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

/**
 * GET /api/new-pkgcontroller/quotes?companyId=
 * For every active plan: what buying it would mean for this company right now
 * (new, upgrade with credit, renewal, or blocked and why), plus the company's
 * open checkouts. Read-only.
 */
export async function quotesGET(req: Request) {
  try {
    const auth = await requireAuthApi();
    if (auth.error) return auth.error;
    const companyId = z.string().min(1).max(100).parse(new URL(req.url).searchParams.get("companyId"));
    if (!(await requireCompanyMember(auth.session.user.id, companyId))) {
      return NextResponse.json({ error: "Active company membership required." }, { status: 403 });
    }
    // Settle card and Chapa checkouts whose webhook never arrived, so quotes
    // and the open-payment list reflect money already received.
    await Promise.all([
      reconcileNewPkgCheckouts(companyId),
      reconcileOpenChapaPayments(companyId, { freshWithinMs: QUOTE_RECHECK_MS }),
      reconcileOpenArifpayPayments(companyId),
    ]);

    const now = new Date();
    const [catalogPlans, exchangeRate] = await Promise.all([
      prisma.newPkgPlan.findMany({ where: { isActive: true } }),
      getServerExchangeRate(),
    ]);
    const plans = await scopeCompanyPlans(prisma, companyId, catalogPlans);
    const allMarkets = [...new Set(plans.flatMap(p => p.marketplaces))];
    const held = await loadHeldPackages(prisma, companyId, allMarkets, now);
    const quotes = Object.fromEntries(plans.map(plan => [plan.id, decidePurchase(plan, held, now, exchangeRate)]));

    const openPayments = (await listOpenPayments(prisma, companyId)).map(payment => ({
      gateway: payment.gateway,
      id: payment.id,
      planIds: payment.planIds,
      planNames: payment.planNames,
      amount: payment.amount,
      currency: payment.currency,
      createdAt: payment.createdAt,
    }));
    return NextResponse.json({ quotes, openPayments });
  } catch (error) {
    return errorResponse(error);
  }
}

const cancelSchema = z.object({
  companyId: z.string().min(1).max(100),
  gateway: z.enum(["CHAPA", "ARIFPAY", "STRIPE", "MANUAL"]),
  id: z.string().min(1).max(200),
}).strict();

/**
 * POST /api/new-pkgcontroller/open-payments/cancel
 * Buyer cancels an unpaid checkout or withdraws a bank-transfer request so they
 * can pay another way. Paid payments are never cancelled here.
 */
export async function cancelOpenPaymentPOST(req: Request) {
  try {
    const auth = await requireAuthApi();
    if (auth.error) return auth.error;
    const input = cancelSchema.parse(await req.json().catch(() => null));
    if (!(await requireCompanyManager(auth.session.user.id, input.companyId))) {
      return NextResponse.json({ error: "Only a company owner or admin can cancel payments." }, { status: 403 });
    }
    // A checkout paid in the meantime is activated, never cancelled.
    if (input.gateway === "CHAPA") await reconcileOpenChapaPayments(input.companyId);
    if (input.gateway === "ARIFPAY") await reconcileOpenArifpayPayments(input.companyId);
    await withCompanyLock(input.companyId, tx =>
      cancelOpenPayment(tx, { ...input, actorId: auth.session.user.id }),
    );
    if (input.gateway === "MANUAL") {
      notifyAdmins({
        type: "PAYMENT_ALERT",
        title: "Bank-transfer request withdrawn",
        body: `${auth.session.user.name} withdrew a pending bank-transfer request. If a wire arrives for it, refund or re-issue.`,
        link: PACKAGE_MANAGER_REQUESTS_LINK,
      });
    }
    return NextResponse.json({ cancelled: true });
  } catch (error) {
    return errorResponse(error);
  }
}
