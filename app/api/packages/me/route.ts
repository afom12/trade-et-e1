import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { effectiveSubscriptionStatus, isSubscriptionCurrentlyActive } from "@/lib/subscription-access-policy";

export async function GET() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const subscriptions = await prisma.userSubscription.findMany({
    where: {
      userId: session.user.id,
    },
    include: {
      package: true,
      company: { select: { id: true, displayName: true, businessTrack: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const primary =
    subscriptions.find((subscription) => isSubscriptionCurrentlyActive(subscription)) ??
    subscriptions.find((subscription) => subscription.status === "PENDING") ??
    null;

  return NextResponse.json({
    // Every live subscription, so a caller can confirm that one specific
    // package finished activating (the Stripe webhook lands asynchronously
    // after the buyer is already back on the site).
    subscriptions: subscriptions.map((subscription) => ({
      id: subscription.id,
      status: subscription.status,
      effectiveStatus: effectiveSubscriptionStatus(subscription),
      packageId: subscription.packageId,
      endDate: subscription.endDate,
      track: subscription.package.track,
      audience: subscription.package.audience,
      packageName: subscription.package.name,
      companyId: subscription.companyId,
      startDate: subscription.startDate,
      requestsRemaining: subscription.requestsRemaining,
      createdAt: subscription.createdAt,
      amount: subscription.package.price,
      currency: subscription.package.currency,
      paymentMethod: subscription.paymentReference?.startsWith("stripe:")
        ? "CARD"
        : "SALES_ASSISTED",
    })),
    plan: primary
      ? {
          id: primary.id,
          status: primary.status,
          endDate: primary.endDate,
          requestsRemaining: primary.requestsRemaining,
          package: {
            id: primary.package.id,
            name: primary.package.name,
            audience: primary.package.audience,
            track: primary.package.track,
          },
          company: primary.company
            ? {
                id: primary.company.id,
                displayName: primary.company.displayName,
                businessTrack: primary.company.businessTrack,
              }
            : null,
        }
      : null,
    subscriptionsCount: subscriptions.length,
  });
}
