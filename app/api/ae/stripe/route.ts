import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

const cartItemSchema = z
  .object({
    productId: z.union([z.string(), z.number()]).optional(),
    product_id: z.union([z.string(), z.number()]).optional(),
    skuId: z.union([z.string(), z.number()]).optional(),
    sku_attr: z.union([z.string(), z.number()]).optional(),
    name: z.string().optional(),
    price: z.union([z.string(), z.number()]),
    currency: z.string().optional(),
    quantity: z.number().int().positive().optional(),
    product_count: z.union([z.string(), z.number()]).optional(),
    logistics_service_name: z.string().optional(),
    logistics: z
      .object({
        service_name: z.string().optional(),
        freight: z.object({ cent: z.number().optional() }).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

const checkoutSchema = z.object({
  cart: z.string().transform((value, ctx) => {
    try {
      return JSON.parse(value);
    } catch {
      ctx.addIssue({ code: "custom", message: "Cart must be valid JSON." });
      return z.NEVER;
    }
  }),
});

function resolveBaseUrl(req: NextRequest) {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    req.nextUrl.origin
  ).replace(/\/$/, "");
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout request." },
      { status: 400 }
    );
  }

  const cartParsed = z.array(cartItemSchema).min(1).safeParse(parsed.data.cart);
  if (!cartParsed.success) {
    return NextResponse.json(
      { error: cartParsed.error.issues[0]?.message ?? "Cart is empty or invalid." },
      { status: 400 }
    );
  }

  const cart = cartParsed.data;
  const currency = (cart[0]?.currency || "USD").toUpperCase();
  const hasMixedCurrency = cart.some(
    (item) => (item.currency || currency).toUpperCase() !== currency
  );
  if (hasMixedCurrency) {
    return NextResponse.json(
      { error: "Checkout requires all cart items to use the same currency." },
      { status: 400 }
    );
  }

  const normalizedCart = cart.map((item) => ({
    product_id: parseInt(String(item.product_id || item.productId || "0")),
    sku_attr: String(item.sku_attr || item.skuId || ""),
    product_count: Number(item.product_count ?? item.quantity ?? 1),
    logistics_service_name:
      item.logistics_service_name ||
      item.logistics?.service_name ||
      "Aliexpress Selection Standard",
    order_memo: "",
    name: item.name || "AliExpress product",
    unit_price: Number(item.price),
    shipping_price: Number(item.logistics?.freight?.cent || 0) / 100,
  }));

  if (
    normalizedCart.some(
      (item) =>
        !item.product_id ||
        !item.sku_attr ||
        !Number.isFinite(item.unit_price) ||
        item.unit_price <= 0 ||
        !Number.isFinite(item.product_count) ||
        item.product_count <= 0
    )
  ) {
    return NextResponse.json(
      { error: "Cart items must include product, SKU, price, and quantity." },
      { status: 400 }
    );
  }

  const amount = normalizedCart.reduce(
    (sum, item) => sum + item.unit_price * item.product_count + item.shipping_price,
    0
  );
  const amountInMinorUnits = Math.round(amount * 100);
  if (amountInMinorUnits < 50) {
    return NextResponse.json(
      { error: "Checkout amount is below Stripe's minimum charge amount." },
      { status: 400 }
    );
  }

  try {
    const checkout = await prisma.aeCheckoutSession.create({
      data: {
        userId: session.user.id,
        amount: amount.toFixed(2),
        currency,
        cart: normalizedCart,
      },
    });

    const baseUrl = resolveBaseUrl(req);
    const stripeSession = await getStripe().checkout.sessions.create({
      success_url: `${baseUrl}/global/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/global/cart?payment=cancelled`,
      payment_method_types: ["card"],
      mode: "payment",
      billing_address_collection: "auto",
      customer_email: session.user.email,
      client_reference_id: checkout.id,
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            product_data: {
              name: `${normalizedCart.length} item${
                normalizedCart.length === 1 ? "" : "s"
              } from TradeEthiopia Global Marketplace`,
              description: "AliExpress dropshipping order processed by TradeEthiopia",
            },
            unit_amount: amountInMinorUnits,
          },
          quantity: 1,
        },
      ],
      metadata: {
        checkoutId: checkout.id,
        flow: "ALIEXPRESS_ORDER",
      },
      payment_intent_data: {
        metadata: {
          checkoutId: checkout.id,
          flow: "ALIEXPRESS_ORDER",
        },
      },
    });

    await prisma.aeCheckoutSession.update({
      where: { id: checkout.id },
      data: { stripeSessionId: stripeSession.id },
    });

    return NextResponse.json({ url: stripeSession.url });
  } catch (error) {
    console.error("Stripe checkout creation failed:", error);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
