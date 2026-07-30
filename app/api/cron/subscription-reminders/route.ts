import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/send";
import { packageExpirationReminderEmail } from "@/lib/email/templates";

export async function GET() {
  try {
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // Fetch all active subscriptions
    const activeSubscriptions = await prisma.userSubscription.findMany({
      where: {
        status: "ACTIVE",
        endDate: {
          gte: now,
          lte: thirtyDaysFromNow,
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        package: { select: { id: true, name: true } },
        company: { select: { id: true, displayName: true } },
      },
    });

    let remindersSent = 0;
    const items = [];

    for (const sub of activeSubscriptions) {
      const daysRemaining = Math.ceil(
        (new Date(sub.endDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      const recipientEmail = sub.user?.email;
      const recipientName = sub.company?.displayName || sub.user?.name || "Valued Subscriber";
      const packageName = sub.package.name;
      const expirationDateStr = new Date(sub.endDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

      if (recipientEmail) {
        const emailContent = packageExpirationReminderEmail({
          userName: recipientName,
          packageName,
          daysRemaining,
          expirationDate: expirationDateStr,
        });

        sendTransactionalEmail({
          to: recipientEmail,
          subject: emailContent.subject,
          html: emailContent.html,
          kind: "package-expiration-reminder",
        });

        remindersSent++;
      }

      items.push({
        id: sub.id,
        userName: recipientName,
        userEmail: recipientEmail,
        packageName,
        daysRemaining,
        endDate: sub.endDate,
      });
    }

    return NextResponse.json({
      success: true,
      expiringSoonCount: activeSubscriptions.length,
      remindersSent,
      items,
    });
  } catch (error: any) {
    console.error("Error running subscription reminders cron:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
