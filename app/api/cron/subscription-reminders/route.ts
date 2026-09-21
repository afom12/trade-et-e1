import { Prisma } from "@/app/generated/prisma/client";
import { NextResponse } from "next/server";

import { sendTransactionalEmailAndWait } from "@/lib/email/send";
import { packageExpirationReminderEmail } from "@/lib/email/templates";
import prisma from "@/lib/prisma";
import {
  isCronRequestAuthorized,
  selectSubscriptionReminderMilestone,
} from "@/lib/subscription-reminders";

export async function GET(request: Request) {
  if (
    !isCronRequestAuthorized(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();
    await prisma.apiRateLimitBucket.deleteMany({ where: { expiresAt: { lt: now } } });
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const activeSubscriptions = await prisma.userSubscription.findMany({
      where: {
        status: "ACTIVE",
        endDate: { gte: now, lte: thirtyDaysFromNow },
        package: { audience: "SELLER" },
        companyId: { not: null },
      },
      include: {
        user: { select: { name: true, email: true } },
        package: { select: { name: true } },
        company: { select: { displayName: true } },
      },
    });

    let remindersSent = 0;
    let remindersSkipped = 0;
    let remindersFailed = 0;

    for (const subscription of activeSubscriptions) {
      const daysRemaining = Math.max(
        0,
        Math.ceil((subscription.endDate.getTime() - now.getTime()) / 86_400_000),
      );
      const milestoneDays = selectSubscriptionReminderMilestone(daysRemaining);
      const recipientEmail = subscription.user.email;
      if (milestoneDays === undefined || !recipientEmail) {
        remindersSkipped++;
        continue;
      }

      try {
        const delivery = await prisma.subscriptionReminderDelivery.create({
          data: { subscriptionId: subscription.id, milestoneDays },
          select: { id: true },
        });

        const email = packageExpirationReminderEmail({
          userName:
            subscription.company?.displayName ||
            subscription.user.name ||
            "Valued Subscriber",
          packageName: subscription.package.name,
          daysRemaining,
          expirationDate: subscription.endDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        });
        const delivered = await sendTransactionalEmailAndWait({
          to: recipientEmail,
          subject: email.subject,
          html: email.html,
          kind: "package-expiration-reminder",
        });

        if (delivered) {
          remindersSent++;
        } else {
          remindersFailed++;
          await prisma.subscriptionReminderDelivery.delete({ where: { id: delivery.id } });
        }
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          remindersSkipped++;
          continue;
        }
        remindersFailed++;
        console.error("Subscription reminder delivery failed:", error);
      }
    }

    return NextResponse.json({
      success: remindersFailed === 0,
      subscriptionsChecked: activeSubscriptions.length,
      remindersSent,
      remindersSkipped,
      remindersFailed,
    });
  } catch (error: unknown) {
    console.error("Error running subscription reminders cron:", error);
    return NextResponse.json(
      { success: false, error: "Subscription reminder run failed." },
      { status: 500 },
    );
  }
}
