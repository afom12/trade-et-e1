import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/send";
import { newsletterSubscriptionConfirmationEmail } from "@/lib/email/templates";
import { newsletterSubscriptionSchema } from "@/lib/validation/newsletter";
import { consumeApiRateLimit } from "@/lib/api-rate-limit";

/**
 * POST /api/newsletter/subscribe
 *
 * Public newsletter intake route for TradeEthiopia Market Intelligence & Factory Deals.
 * Upserts the subscriber record, marks status as SUBSCRIBED, and triggers a confirmation email.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = newsletterSubscriptionSchema.safeParse(body);

    if (!parsed.success) {
      const errorMessage = parsed.error.issues[0]?.message || "Valid email address is required";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    // Rate-limit by client IP to prevent abuse (10 requests per 10 minutes)
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const rateLimit = await consumeApiRateLimit({
      namespace: "newsletter-subscribe",
      identity: ip,
      limit: 10,
      windowMs: 10 * 60 * 1000,
    });

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many subscription attempts. Please wait a moment before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    // Upsert subscriber record and explicitly mark status as SUBSCRIBED
    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email: parsed.data.email },
      create: {
        email: parsed.data.email,
        status: "SUBSCRIBED",
      },
      update: {
        status: "SUBSCRIBED",
      },
    });

    // Send confirmation email via email notification system
    const emailPayload = newsletterSubscriptionConfirmationEmail({ email: subscriber.email });
    sendTransactionalEmail({
      to: subscriber.email,
      subject: emailPayload.subject,
      html: emailPayload.html,
      kind: "newsletter_subscription_confirmed",
    });

    return NextResponse.json({
      success: true,
      message: "Subscribed successfully",
      status: "subscribed",
      email: subscriber.email,
    });
  } catch (error) {
    console.error("[newsletter:subscribe] Failed to process subscription:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while processing your subscription. Please try again." },
      { status: 500 }
    );
  }
}
