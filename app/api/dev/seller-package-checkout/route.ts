import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { STREAM_TO_MARKETPLACE } from "@/lib/seller-package-cart";
import { getSellerTestStripe, isSellerTestCheckoutEnabled } from "@/lib/stripe-test-checkout";

export const runtime = "nodejs";

const requestSchema = z.object({
  planIds: z.array(z.string().min(1)).min(1).max(5),
  marketIds: z.array(z.string().min(1)).min(1).max(5),
  destination: z.string().min(1).max(512),
});

function safeDestination(value: string) {
  return value.startsWith("/onboarding/") && !value.startsWith("//") ? value : null;
}

export async function POST(request: NextRequest) {
  if (!isSellerTestCheckoutEnabled()) {
    return NextResponse.json({ error: "Test checkout is disabled." }, { status: 404 });
  }
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in before purchasing a seller package." }, { status: 401 });
  }
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid checkout request." }, { status: 400 });
  }
  const destination = safeDestination(parsed.data.destination);
  if (!destination) {
    return NextResponse.json({ error: "Invalid seller onboarding destination." }, { status: 400 });
  }
  const uniquePlanIds = [...new Set(parsed.data.planIds)];
  const plans = await prisma.newPkgPlan.findMany({ where: { id: { in: uniquePlanIds }, isActive: true } });
  if (plans.length !== uniquePlanIds.length) {
    return NextResponse.json({ error: "A selected seller package is no longer available." }, { status: 404 });
  }
  const requiredMarketplaces = parsed.data.marketIds
    .map((marketId) => STREAM_TO_MARKETPLACE[marketId])
    .filter((marketplace) => Boolean(marketplace));
  if (!requiredMarketplaces.every((marketplace) => plans.some((plan) => plan.marketplaces.includes(marketplace)))) {
    return NextResponse.json({ error: "The selected packages do not cover every selected marketplace." }, { status: 400 });
  }
  const currencies = new Set(plans.map((plan) => plan.currency.toLowerCase()));
  if (currencies.size !== 1) {
    return NextResponse.json(
      { error: "Stripe test checkout supports one currency at a time. Select only ETB packages or only USD packages." },
      { status: 400 },
    );
  }
  const currency = [...currencies][0];
  try {
    const publishableKey =
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_TEST_PUBLISHABLE_KEY;
    // Embedded checkout needs a publishable key; without one, fall back to
    // Stripe's hosted page, which only needs the secret key.
    const embedded = Boolean(publishableKey?.startsWith("pk_test_"));
    const lineItems = plans.map((plan) => {
      const amount = Math.round(Number(plan.price) * 100);
      if (!Number.isSafeInteger(amount) || amount < 50) throw new Error(`Invalid price for package ${plan.id}.`);
      return {
        quantity: 1,
        price_data: {
          currency,
          unit_amount: amount,
          product_data: { name: plan.name, description: plan.description },
        },
      };
    });
    const baseUrl = (process.env.NEXT_BASE_URL || request.nextUrl.origin).replace(/\/$/, "");
    const completeUrl = `${baseUrl}/api/dev/seller-package-checkout/complete?session_id={CHECKOUT_SESSION_ID}`;
    const checkout = await getSellerTestStripe().checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: session.user.email,
      line_items: lineItems,
      ...(embedded
        ? { ui_mode: "embedded" as const, return_url: completeUrl }
        : { success_url: completeUrl, cancel_url: `${baseUrl}/mydashboard/buyer?payment=cancelled` }),
      metadata: {
        flow: "SELLER_PACKAGE_TEST",
        userId: session.user.id,
        planIds: uniquePlanIds.join(","),
        destination,
      },
    });
    if (!embedded) return NextResponse.json({ url: checkout.url });
    return NextResponse.json({ clientSecret: checkout.client_secret, publishableKey });
  } catch (error) {
    console.error("Stripe seller test checkout creation failed:", error);
    return NextResponse.json({ error: "Stripe test checkout could not be initialized." }, { status: 502 });
  }
}
