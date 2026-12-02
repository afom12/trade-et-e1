import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { createAdminNotifications } from "@/features/notifications/server/notify";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  extractAliExpressOrderIds,
  placeAliExpressOrder,
  type AeOrderCartItem,
} from "@/lib/ae-order-placement";
import { activatePaidPackageSubscription } from "@/lib/package-subscription-activation";
import { getStripe } from "@/lib/stripe";
import {
  expireNewPkgCheckout,
  fulfillNewPkgCheckout,
  NEW_PKG_CHECKOUT_FLOW,
} from "@/lib/new-pkgcontroller/stripe-checkout";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.text();
  const headerStore = await headers();
  const signature = headerStore.get("Stripe-Signature");

  if (!signature || !process.env.STRIPE_WEBHOOK_SIGNING_SECRET) {
    return new NextResponse("Missing Stripe webhook signature configuration", {
      status: 400,
    });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SIGNING_SECRET
    );
  } catch (error) {
    console.error("Stripe webhook signature verification failed:", error);
    return new NextResponse("Webhook error", { status: 400 });
  }

  if (event.type === "checkout.session.expired") {
    const expired = event.data.object as Stripe.Checkout.Session;
    if (expired.metadata?.flow === NEW_PKG_CHECKOUT_FLOW) {
      await expireNewPkgCheckout(expired);
    }
    return new NextResponse(null, { status: 200 });
  }

  if (event.type !== "checkout.session.completed") {
    return new NextResponse(null, { status: 200 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.mode !== "payment") {
    return new NextResponse(null, { status: 200 });
  }

  // Package Manager (new pkgcontroller) international card purchases.
  if (session.metadata?.flow === NEW_PKG_CHECKOUT_FLOW) {
    const result = await fulfillNewPkgCheckout(session);
    return new NextResponse(result.status === 200 ? null : result.message, { status: result.status });
  }

  if (session.metadata?.flow === "PACKAGE_PURCHASE") {
    const paymentIntentId =
      typeof session.payment_intent === "string" ? session.payment_intent : null;
    const userId = session.metadata.userId;
    const packageId = session.metadata.packageId;

    if (!paymentIntentId || !userId || !packageId) {
      return new NextResponse("Missing package payment metadata", { status: 400 });
    }

    const payment = await getStripe().paymentIntents.retrieve(paymentIntentId);
    if (payment.status !== "succeeded") {
      return new NextResponse(null, { status: 200 });
    }

    try {
      await activatePaidPackageSubscription({
        userId,
        companyId: session.metadata.companyId || null,
        packageId,
        paymentReference: `stripe:${payment.id}`,
      });
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      // Paid but refused (for example a duplicate): record for an admin and
      // acknowledge so Stripe does not retry an event that cannot succeed.
      console.error(`Package payment stripe:${payment.id} needs review:`, error.message);
      await createAdminNotifications(prisma, [{
        eventKey: `stripe-legacy-review:${payment.id}`,
        type: "PAYMENT_ALERT",
        title: "Card payment needs review",
        body: `stripe:${payment.id}: ${error.message}`.slice(0, 500),
        link: "/dashboard/packages",
      }]).catch(alertError => console.error("Payment alert failed:", alertError));
    }

    return new NextResponse(null, { status: 200 });
  }

  if (session.metadata?.flow !== "ALIEXPRESS_ORDER") {
    return new NextResponse(null, { status: 200 });
  }

  const checkoutId = session.metadata.checkoutId || session.client_reference_id;
  if (!checkoutId) {
    return new NextResponse("Missing checkout id", { status: 400 });
  }

  const checkout = await prisma.aeCheckoutSession.findFirst({
    where: {
      OR: [{ id: checkoutId }, { stripeSessionId: session.id }],
    },
  });

  if (!checkout) {
    return new NextResponse("Checkout session not found", { status: 404 });
  }

  if (checkout.status === "COMPLETE") {
    return new NextResponse(null, { status: 200 });
  }

  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : null;
  if (!paymentIntentId) {
    await prisma.aeCheckoutSession.update({
      where: { id: checkout.id },
      data: { status: "PAYMENT_FAILED", error: "Stripe session has no payment intent." },
    });
    return new NextResponse("Missing payment intent", { status: 400 });
  }

  const payment = await getStripe().paymentIntents.retrieve(paymentIntentId);
  if (payment.status !== "succeeded") {
    await prisma.aeCheckoutSession.update({
      where: { id: checkout.id },
      data: {
        status: "PAYMENT_FAILED",
        stripePaymentIntentId: payment.id,
        error: `PaymentIntent status is ${payment.status}.`,
      },
    });
    return new NextResponse(null, { status: 200 });
  }

  await prisma.aeCheckoutSession.update({
    where: { id: checkout.id },
    data: {
      status: "PROCESSING",
      stripeSessionId: session.id,
      stripePaymentIntentId: payment.id,
      error: null,
    },
  });

  const cart = checkout.cart as unknown as Array<
    AeOrderCartItem & { unit_price?: number; shipping_price?: number; name?: string }
  >;

  const existingPayment = await prisma.aePayment.findFirst({
    where: { stripePaymentId: payment.id },
    select: { id: true },
  });

  if (!existingPayment) {
    await prisma.$transaction(
      cart.map((item) =>
        prisma.aePayment.create({
          data: {
            userId: checkout.userId,
            productId: String(item.product_id || item.productId || ""),
            productCount: Number(item.product_count || item.quantity || 1),
            skuAttr: String(item.sku_attr || ""),
            stripePaymentId: payment.id,
            stripePaymentCurrency: payment.currency,
            stripePrice: new Prisma.Decimal(payment.amount).div(100),
          },
        })
      )
    );
  }

  const aeResult = await placeAliExpressOrder(cart);
  if (!aeResult.success) {
    await prisma.aeCheckoutSession.update({
      where: { id: checkout.id },
      data: { status: "AE_FAILED", error: aeResult.error },
    });
    return new NextResponse(aeResult.error, { status: 500 });
  }

  const orderIds = extractAliExpressOrderIds(aeResult);
  if (orderIds.length) {
    await prisma.$transaction(
      orderIds.map((orderId) =>
        prisma.aeOrder.create({
          data: {
            userId: checkout.userId,
            orderId,
          },
        })
      )
    );
  }

  await prisma.aeCheckoutSession.update({
    where: { id: checkout.id },
    data: { status: "COMPLETE", error: null },
  });

  return new NextResponse(null, { status: 200 });
}
