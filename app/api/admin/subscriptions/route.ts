import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { adminSubscriptionActionSchema } from "@/lib/validation/package-request";
import { sendTransactionalEmail } from "@/lib/email/send";
import { packageApprovalEmail } from "@/lib/email/templates";

export async function GET(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const trackParam = searchParams.get("track");

    const whereClause: Record<string, unknown> = {};
    if (statusParam === "EXPIRING_SOON") {
      const now = new Date();
      const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      whereClause.status = "ACTIVE";
      whereClause.endDate = { gte: now, lte: thirtyDays };
    } else if (statusParam && statusParam !== "ALL") {
      whereClause.status = statusParam;
    }
    if (trackParam === "INTERNATIONAL_B2B" || trackParam === "LOCAL_B2B") {
      whereClause.package = { track: trackParam };
    }

    const subscriptions = await prisma.userSubscription.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: {
        package: true,
        company: {
          select: { id: true, displayName: true, legalName: true, phone: true, email: true, businessTrack: true },
        },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ subscriptions }, { status: 200 });
  } catch (error: unknown) {
    console.error("Fetch admin subscriptions failed:", error);
    return NextResponse.json({ error: "Failed to fetch subscription requests." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = adminSubscriptionActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
    }
    const { id, action, paymentReference } = parsed.data;

    const subscription = await prisma.userSubscription.findUnique({
      where: { id },
      include: {
        package: true,
        user: { select: { id: true, name: true, email: true } },
        company: { select: { id: true, displayName: true } },
      },
    });
    if (!subscription) {
      return NextResponse.json({ error: "Subscription request not found." }, { status: 404 });
    }
    if (subscription.status !== "PENDING") {
      return NextResponse.json({ error: "Only pending requests can be approved or rejected." }, { status: 409 });
    }

    if (action === "REJECT") {
      const updated = await prisma.userSubscription.update({
        where: { id },
        data: { status: "CANCELLED", ...(paymentReference ? { paymentReference } : {}) },
      });
      return NextResponse.json({ subscription: updated });
    }

    const now = new Date();
    const endDate = new Date(now.getTime() + subscription.package.durationDays * 24 * 60 * 60 * 1000);

    const updated = await prisma.$transaction(async (tx) => {
      if (subscription.companyId) {
        await tx.userSubscription.updateMany({
          where: { companyId: subscription.companyId, status: "ACTIVE", id: { not: id } },
          data: { status: "EXPIRED" },
        });
      } else {
        await tx.userSubscription.updateMany({
          where: {
            userId: subscription.userId,
            companyId: null,
            status: "ACTIVE",
            id: { not: id },
            package: { audience: "BUYER", track: subscription.package.track },
          },
          data: { status: "EXPIRED" },
        });
      }
      return tx.userSubscription.update({
        where: { id },
        data: {
          status: "ACTIVE",
          startDate: now,
          endDate,
          requestsRemaining: subscription.package.maxRequests,
          ...(paymentReference ? { paymentReference } : {}),
        },
      });
    });

    // Send transactional email to user upon package approval
    const recipientEmail = subscription.user?.email;
    const recipientName = subscription.company?.displayName || subscription.user?.name || "Subscriber";
    if (recipientEmail) {
      const emailContent = packageApprovalEmail({
        userName: recipientName,
        packageName: subscription.package.name,
        durationDays: subscription.package.durationDays,
        paymentReference: paymentReference || updated.paymentReference,
      });
      sendTransactionalEmail({
        to: recipientEmail,
        subject: emailContent.subject,
        html: emailContent.html,
        kind: "package-approval-notification",
      });
    }

    return NextResponse.json({ subscription: updated });
  } catch (error: unknown) {
    console.error("Update subscription error:", error);
    return NextResponse.json({ error: "Failed to update subscription request." }, { status: 500 });
  }
}
