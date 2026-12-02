import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthApi } from "@/lib/require-auth";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { OpenPaymentError } from "@/lib/new-pkgcontroller/open-payments";
import {
  ChapaAmountLimitError,
  ChapaConfigurationError,
  ChapaEmailError,
  createChapaSellerOnboardingCheckout,
  describePaidChapaCheckout,
  getPaidChapaSellerOnboardingCheckout,
} from "@/lib/payments/chapa";
import { chapaTransactionReferenceSchema } from "@/lib/payments/chapa/schemas";

export const runtime = "nodejs";

const createSchema = z.object({
  planIds: z.array(z.string().min(1).max(100)).min(1).max(5)
    .refine(ids => new Set(ids).size === ids.length, "Duplicate packages."),
  marketIds: z.array(z.string().min(1).max(50)).max(5).optional(),
  destination: z.string().min(1).max(512),
  businessCountryCode: z.literal("ET"),
}).strict();

function baseUrl(request: Request) {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    new URL(request.url).origin
  ).replace(/\/$/, "");
}

function errorResponse(error: unknown, fallback: string) {
  if (error instanceof ChapaAmountLimitError || error instanceof ChapaEmailError) {
    return NextResponse.json(error.toJSON(), { status: error.status });
  }
  if (error instanceof ChapaConfigurationError) {
    console.error("Chapa is misconfigured:", error.message);
    return NextResponse.json({ error: "Chapa payments are temporarily unavailable. Please pay by card or try again later." }, { status: 503 });
  }
  // PAYMENT_RECEIVED: already paid and unused; the page continues to business details.
  if (error instanceof OpenPaymentError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error(`${fallback}:`, error);
  return NextResponse.json({ error: fallback }, { status: 502 });
}

export async function POST(request: Request) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid checkout request." }, { status: 400 });
  }
  try {
    const result = await createChapaSellerOnboardingCheckout({
      userId: auth.session.user.id,
      email: auth.session.user.email,
      name: auth.session.user.name,
      planIds: parsed.data.planIds,
      destination: parsed.data.destination,
      baseUrl: baseUrl(request),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Chapa payment could not be started. Please try again.");
  }
}

export async function GET(request: Request) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const parsed = chapaTransactionReferenceSchema.safeParse(new URL(request.url).searchParams.get("tx_ref"));
  if (!parsed.success) return NextResponse.json({ error: "Invalid Chapa transaction reference." }, { status: 400 });
  try {
    const checkout = await getPaidChapaSellerOnboardingCheckout(parsed.data, auth.session.user.id);
    return NextResponse.json(await describePaidChapaCheckout(checkout));
  } catch (error) {
    return errorResponse(error, "Chapa payment could not be verified. Please try again.");
  }
}
