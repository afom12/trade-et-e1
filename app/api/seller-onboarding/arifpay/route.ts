import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthApi } from "@/lib/require-auth";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { OpenPaymentError } from "@/lib/new-pkgcontroller/open-payments";
import {
  ArifpayAmountLimitError,
  ArifpayConfigurationError,
  createArifpaySellerOnboardingCheckout,
  getPaidArifpaySellerOnboardingCheckout,
  arifpayNonceSchema,
} from "@/lib/payments/arifpay";

import { ARIFPAY_UNAVAILABLE_MESSAGE, canStartCheckout } from "@/lib/payments/checkout-providers";

export const runtime = "nodejs";

const createSchema = z
  .object({
    planIds: z
      .array(z.string().min(1).max(100))
      .min(1)
      .max(5)
      .refine((ids) => new Set(ids).size === ids.length, "Duplicate packages."),
    marketIds: z.array(z.string().min(1).max(50)).max(5).optional(),
    destination: z.string().min(1).max(512),
    businessCountryCode: z.literal("ET"),
    phone: z.string().trim().optional(),
  })
  .strict();

function baseUrl(request: Request) {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    new URL(request.url).origin
  ).replace(/\/$/, "");
}

function errorResponse(error: unknown, fallback: string) {
  if (error instanceof ArifpayAmountLimitError) {
    return NextResponse.json(error.toJSON(), { status: error.status });
  }
  if (error instanceof ArifpayConfigurationError) {
    console.error("ArifPay is misconfigured:", error.message);
    return NextResponse.json(
      { error: "ArifPay payments are temporarily unavailable. Please pay by card or try again later." },
      { status: 503 },
    );
  }
  if (error instanceof OpenPaymentError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(`${fallback}:`, error);
  return NextResponse.json({ error: fallback }, { status: 502 });
}

export async function POST(request: Request) {
  // New ArifPay checkouts are switched off; GET still verifies paid checkouts.
  if (!canStartCheckout("ARIFPAY")) {
    return NextResponse.json({ error: ARIFPAY_UNAVAILABLE_MESSAGE, code: "PROVIDER_DISABLED" }, { status: 503 });
  }
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid checkout request." },
      { status: 400 },
    );
  }

  try {
    const result = await createArifpaySellerOnboardingCheckout({
      userId: auth.session.user.id,
      email: auth.session.user.email,
      phone: parsed.data.phone,
      businessCountryCode: parsed.data.businessCountryCode,
      planIds: parsed.data.planIds,
      marketIds: parsed.data.marketIds ?? [],
      destination: parsed.data.destination,
      baseUrl: baseUrl(request),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error, "ArifPay payment could not be started. Please try again.");
  }
}

export async function GET(request: Request) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const nonceParam = new URL(request.url).searchParams.get("nonce") || new URL(request.url).searchParams.get("tx_ref");
  const parsed = arifpayNonceSchema.safeParse(nonceParam);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ArifPay transaction nonce." }, { status: 400 });
  }

  try {
    const checkout = await getPaidArifpaySellerOnboardingCheckout(parsed.data, auth.session.user.id);
    if (!checkout) {
      return NextResponse.json({ error: "Payment not found or not yet completed." }, { status: 404 });
    }
    return NextResponse.json({
      nonce: checkout.intent.nonce,
      sessionId: checkout.intent.nonce,
      provider: "ARIFPAY",
      claimed: Boolean(checkout.intent.claimedAt),
      amountTotal: Number(checkout.intent.amount),
      currency: checkout.intent.currency,
      packages: checkout.plans.map(plan => ({ id: plan.id, name: plan.name, price: plan.price, currency: plan.currency, marketplaces: plan.marketplaces })),
      paidAt: checkout.intent.paidAt?.toISOString(),
    });
  } catch (error) {
    return errorResponse(error, "ArifPay payment could not be verified. Please try again.");
  }
}
