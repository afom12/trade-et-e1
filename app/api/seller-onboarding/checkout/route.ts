import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthApi } from "@/lib/require-auth";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import {
  createSellerOnboardingCheckout,
  describePaidCheckout,
  getPaidSellerOnboardingCheckout,
} from "@/lib/seller-onboarding-checkout";
import { isCheckoutSessionId } from "@/lib/seller-onboarding-journey";
import { isWorldCountryCode } from "@/lib/countries";

export const runtime = "nodejs";

const createSchema = z
  .object({
    planIds: z
      .array(z.string().min(1).max(100))
      .min(1)
      .max(5)
      .refine(ids => new Set(ids).size === ids.length, "Duplicate packages."),
    marketIds: z.array(z.string().min(1).max(50)).max(5).optional(),
    destination: z.string().min(1).max(512),
    businessCountryCode: z
      .string()
      .length(2)
      .transform(value => value.toUpperCase())
      .refine(isWorldCountryCode, "Select a valid business country.")
      .optional(),
    paymentType: z.enum(["STRIPE", "LOCAL_ADMIN"]).optional(),
  })
  .strip();

function baseUrl(request: Request) {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    new URL(request.url).origin
  ).replace(/\/$/, "");
}

function errorResponse(error: unknown, fallback: string) {
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error(`${fallback}:`, error);
  return NextResponse.json({ error: fallback }, { status: 502 });
}

/** Starts card payment for packages chosen before the seller company exists. */
export async function POST(request: Request) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid checkout request." }, { status: 400 });
  }
  try {
    const result = await createSellerOnboardingCheckout({
      userId: auth.session.user.id,
      email: auth.session.user.email,
      planIds: parsed.data.planIds,
      destination: parsed.data.destination,
      baseUrl: baseUrl(request),
      businessCountryCode: parsed.data.businessCountryCode,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Card payment could not be started. Please try again.");
  }
}

/** Verifies a returned checkout session and describes what was paid. */
export async function GET(request: Request) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!isCheckoutSessionId(sessionId)) {
    return NextResponse.json({ error: "Invalid payment session." }, { status: 400 });
  }
  try {
    const checkout = await getPaidSellerOnboardingCheckout(sessionId, auth.session.user.id);
    return NextResponse.json(await describePaidCheckout(checkout));
  } catch (error) {
    return errorResponse(error, "Payment could not be verified. Please try again.");
  }
}
