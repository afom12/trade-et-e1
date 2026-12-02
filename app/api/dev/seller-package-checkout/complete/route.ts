import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  createSellerTestCheckoutGrant,
  getSellerTestStripe,
  isSellerTestCheckoutEnabled,
  SELLER_TEST_CHECKOUT_COOKIE,
} from "@/lib/stripe-test-checkout";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!isSellerTestCheckoutEnabled()) return new NextResponse("Not found", { status: 404 });
  const authSession = await auth.api.getSession({ headers: request.headers });
  if (!authSession?.user?.id) return NextResponse.redirect(new URL("/sign-in", request.url));
  const sessionId = request.nextUrl.searchParams.get("session_id");
  if (!sessionId?.startsWith("cs_test_")) return new NextResponse("Invalid Stripe test session.", { status: 400 });

  const checkout = await getSellerTestStripe().checkout.sessions.retrieve(sessionId);
  const destination = checkout.metadata?.destination;
  if (
    checkout.metadata?.flow !== "SELLER_PACKAGE_TEST" ||
    checkout.metadata.userId !== authSession.user.id ||
    checkout.payment_status !== "paid" ||
    !destination?.startsWith("/onboarding/") ||
    destination.startsWith("//")
  ) {
    return new NextResponse("Payment has not been verified for this account.", { status: 403 });
  }
  const response = NextResponse.redirect(new URL(destination, request.url));
  response.cookies.set(
    SELLER_TEST_CHECKOUT_COOKIE,
    createSellerTestCheckoutGrant({
      userId: authSession.user.id,
      destination,
      sessionId: checkout.id,
      expiresAt: Date.now() + 60 * 60 * 1000,
    }),
    { httpOnly: true, sameSite: "lax", secure: false, path: "/onboarding", maxAge: 60 * 60 },
  );
  return response;
}
