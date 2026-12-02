import { alertDuplicateOnboardingPayments } from "@/lib/seller-onboarding-payment-guard";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { companyOnboardingInputSchema } from "@/lib/validation/company-onboarding";
import { Prisma } from "@/app/generated/prisma/client";
import { isTransientDatabaseError, retryOnce } from "@/lib/transient-database-error";
import { fail, HttpError } from "@/lib/new-pkgcontroller/errors";
import { withScopedLock } from "@/lib/new-pkgcontroller/locking";
import {
  claimSellerOnboardingCheckout,
  getPaidSellerOnboardingCheckout,
  hasActiveCompany,
  requestOnboardingLocalPackages,
  type PaidOnboardingCheckout,
} from "@/lib/seller-onboarding-checkout";
import { canCreateSellerAccount, isCheckoutSessionId, PAYMENT_REQUIRED_MESSAGE } from "@/lib/seller-onboarding-journey";
import prisma from "@/lib/prisma";
import { getTrialSettings } from "@/lib/seller-trial-settings";
import { marketplacesForStreams } from "@/lib/seller-onboarding-trial";
import { enabledTrialMarketplaces } from "@/lib/seller-trial";
import {
  claimChapaSellerOnboardingCheckout,
  getPaidChapaSellerOnboardingCheckout,
  chapaTransactionReferenceSchema,
  type PaidChapaOnboardingCheckout,
} from "@/lib/payments/chapa";
import { arifpayNonceSchema, claimArifpaySellerOnboardingCheckout, getPaidArifpaySellerOnboardingCheckout } from "@/lib/payments/arifpay";

/** Packages chosen in the Become-seller journey, settled when the company is created. */
const packageSelectionSchema = z.object({
  checkoutSessionId: z.string().refine(isCheckoutSessionId, "Invalid payment session.").optional(),
  chapaTransactionReference: chapaTransactionReferenceSchema.optional(),
  arifpayNonce: arifpayNonceSchema.optional(),
  cartPlanIds: z.array(z.string().min(1).max(100)).max(10).optional(),
  /** The seller chose the free trial: the account may be created without payment. */
  freeTrial: z.boolean().optional(),
  /** Sell journey ids of the marketplaces whose trial was chosen (e.g. "local_market"). */
  trialMarkets: z.array(z.string().min(1).max(40)).max(10).optional(),
}).refine(value => [value.checkoutSessionId, value.chapaTransactionReference, value.arifpayNonce].filter(Boolean).length <= 1, "Choose one payment provider.");

export async function POST(request: Request) {
  try {
    const requestHeaders = await headers();
    let session: Awaited<ReturnType<typeof auth.api.getSession>>;
    try {
      session = await retryOnce(() => auth.api.getSession({ headers: requestHeaders }));
    } catch (error: unknown) {
      console.error("Company onboarding session lookup failed:", error);
      return NextResponse.json(
        { error: "The database connection is temporarily unavailable. Please try again." },
        { status: 503 },
      );
    }

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;

    const body = await request.json().catch(() => null);
    const parsed = companyOnboardingInputSchema.safeParse(body);
    const selection = packageSelectionSchema.safeParse(body ?? {});

    if (!parsed.success || !selection.success) {
      const issue = parsed.success ? selection.error?.issues[0] : parsed.error.issues[0];
      return NextResponse.json(
        {
          error: issue?.message ?? "Invalid onboarding payload.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { checkoutSessionId, chapaTransactionReference, arifpayNonce, cartPlanIds = [], freeTrial: trialRequested = false, trialMarkets } =
      selection.data;
    // The trial only skips payment while a chosen marketplace has it switched on
    // (Package Manager → Free trial). Older clients send no marketplaces: any trial counts.
    let freeTrial = false;
    if (trialRequested) {
      const offered = enabledTrialMarketplaces(await getTrialSettings());
      const chosen = trialMarkets ? marketplacesForStreams(trialMarkets) : offered;
      freeTrial = chosen.some((marketplace) => offered.includes(marketplace));
    }

    // Verify the card payment with Stripe before opening the transaction.
    let checkout: PaidOnboardingCheckout | null = null;
    if (checkoutSessionId) {
      checkout = await getPaidSellerOnboardingCheckout(checkoutSessionId, userId);
    }
    let chapaCheckout: PaidChapaOnboardingCheckout | null = null;
    if (chapaTransactionReference) {
      chapaCheckout = await getPaidChapaSellerOnboardingCheckout(chapaTransactionReference, userId);
    }
    const arifpayCheckout = arifpayNonce ? await getPaidArifpaySellerOnboardingCheckout(arifpayNonce, userId) : null;

    // No seller account without a confirmed payment, a free package or the free trial.
    if (!checkout && !chapaCheckout && !arifpayCheckout) {
      const requestedPlans = cartPlanIds.length
        ? await prisma.newPkgPlan.findMany({
            where: { id: { in: [...new Set(cartPlanIds)] } },
            select: { price: true, currency: true, isActive: true },
          })
        : [];
      if (!canCreateSellerAccount({ paid: false, requestedPlans, freeTrial })) {
        return NextResponse.json({ error: PAYMENT_REQUIRED_MESSAGE, code: "PAYMENT_REQUIRED" }, { status: 402 });
      }
    }

    // Serialized per user: a double submit cannot create two companies or
    // claim one payment twice. Company, membership and packages commit together.
    const result = await withScopedLock(`seller-onboarding:user:${userId}`, async tx => {
      if (await hasActiveCompany(userId, tx)) {
        fail(409, "You already have a seller workspace.");
      }

      // Verification is submitted only after required files are stored and
      // recorded through /api/company/documents.
      const company = await tx.company.create({
        data: {
          businessTrack: input.businessTrack,
          onboardingMarkets: input.selectedMarkets,
          legalName: input.legalName,
          displayName: input.displayName,
          registrationNo: input.registrationNo ?? null,
          tinNumber: input.tinNumber ?? null,
          countryCode: input.countryCode,
          region: input.region,
          city: input.city,
          addressLine1: input.addressLine1,
          addressLine2: input.addressLine2 ?? null,
          phone: input.phone,
          email: input.email,
          website: input.website ?? null,
          status: "DRAFT",
          isTrustBadge: input.applyTrustBadge,
          members: {
            create: {
              userId,
              role: "OWNER",
              status: "ACTIVE",
              invitedByUserId: userId,
              joinedAt: new Date(),
            },
          },
        },
        select: { id: true },
      });

      const paid = checkout
        ? await claimSellerOnboardingCheckout(tx, { companyId: company.id, userId, checkout })
        : chapaCheckout
          ? await claimChapaSellerOnboardingCheckout(tx, { companyId: company.id, userId, checkout: chapaCheckout })
          : arifpayCheckout
            ? await claimArifpaySellerOnboardingCheckout(tx, { companyId: company.id, userId, nonce: arifpayCheckout.intent.nonce })
        : { activated: 0, pendingReview: 0 };
      const paidPlanIds = new Set(checkout?.planIds ?? chapaCheckout?.intent.newPkgPlanIds ?? arifpayCheckout?.intent.newPkgPlanIds ?? []);
      const pendingApproval = await requestOnboardingLocalPackages(tx, {
        companyId: company.id,
        userId,
        planIds: cartPlanIds.filter(id => !paidPlanIds.has(id)),
      });

      return { companyId: company.id, packages: { ...paid, pendingApproval } };
    });

    // Any other paid onboarding payment by this person is now a duplicate.
    if (checkout || chapaCheckout || arifpayCheckout) void alertDuplicateOnboardingPayments(userId, session.user.name, session.user.email);
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const fields = Array.isArray(error.meta?.target) ? error.meta.target.map(String) : [];
      if (fields.includes("paymentReference")) {
        return NextResponse.json(
          { error: "This payment has already been used to set up a seller workspace." },
          { status: 409 },
        );
      }
      const label = fields.includes("tinNumber")
        ? "TIN number"
        : fields.includes("registrationNo")
          ? "registration number"
          : "company identifier";
      return NextResponse.json(
        { error: `A company with this ${label} already exists.` },
        { status: 409 },
      );
    }
    if (isTransientDatabaseError(error)) {
      return NextResponse.json(
        { error: "The database connection is temporarily unavailable. Please try again." },
        { status: 503 },
      );
    }
    console.error("Failed to create company onboarding profile:", error);
    return NextResponse.json(
      { error: "Failed to create company onboarding profile." },
      { status: 500 }
    );
  }
}
