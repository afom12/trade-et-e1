import { Prisma } from "@/app/generated/prisma/client";
import { NextResponse } from "next/server";

import { sendTransactionalEmailAndWait } from "@/lib/email/send";
import { packageExpirationReminderEmail } from "@/lib/email/templates";
import prisma from "@/lib/prisma";
import {
  daysUntil,
  isCronRequestAuthorized,
  REMINDER_WINDOW_DAYS,
  selectNewPkgReminderCandidates,
  selectSubscriptionReminderMilestone,
} from "@/lib/subscription-reminders";

type Counts = { checked: number; sent: number; skipped: number; failed: number };

type Reminder = {
  recipientEmail: string | null;
  userName: string;
  packageName: string;
  endDate: Date;
  renewPath?: string;
  /** Records the milestone; throws P2002 when it was already claimed. */
  claim: (milestoneDays: number) => Promise<{ id: string }>;
  release: (deliveryId: string) => Promise<unknown>;
};

async function sendReminder(reminder: Reminder, now: Date, counts: Counts) {
  const daysRemaining = daysUntil(reminder.endDate, now);
  const milestoneDays = selectSubscriptionReminderMilestone(daysRemaining);
  if (milestoneDays === undefined || !reminder.recipientEmail) {
    counts.skipped++;
    return;
  }

  try {
    const delivery = await reminder.claim(milestoneDays);
    const email = packageExpirationReminderEmail({
      userName: reminder.userName,
      packageName: reminder.packageName,
      daysRemaining,
      expirationDate: reminder.endDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      renewPath: reminder.renewPath,
    });
    const delivered = await sendTransactionalEmailAndWait({
      to: reminder.recipientEmail,
      subject: email.subject,
      html: email.html,
      kind: "package-expiration-reminder",
    });

    if (delivered) {
      counts.sent++;
    } else {
      counts.failed++;
      await reminder.release(delivery.id);
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      counts.skipped++;
      return;
    }
    counts.failed++;
    console.error("Subscription reminder delivery failed:", error);
  }
}

/** Legacy service-package subscriptions (`user_subscriptions`). */
async function remindLegacySubscriptions(now: Date, counts: Counts) {
  const windowEnd = new Date(now.getTime() + REMINDER_WINDOW_DAYS * 86_400_000);
  const subscriptions = await prisma.userSubscription.findMany({
    where: {
      status: "ACTIVE",
      endDate: { gte: now, lte: windowEnd },
      package: { audience: "SELLER" },
      companyId: { not: null },
    },
    include: {
      user: { select: { name: true, email: true } },
      package: { select: { name: true } },
      company: { select: { displayName: true } },
    },
  });
  counts.checked += subscriptions.length;

  for (const subscription of subscriptions) {
    await sendReminder(
      {
        recipientEmail: subscription.user.email,
        userName: subscription.company?.displayName || subscription.user.name || "Valued Subscriber",
        packageName: subscription.package.name,
        endDate: subscription.endDate,
        claim: (milestoneDays) =>
          prisma.subscriptionReminderDelivery.create({
            data: { subscriptionId: subscription.id, milestoneDays },
            select: { id: true },
          }),
        release: (id) => prisma.subscriptionReminderDelivery.delete({ where: { id } }),
      },
      now,
      counts,
    );
  }
}

/** Package Manager subscriptions (`new_pkg_subscriptions`). */
async function remindNewPkgSubscriptions(now: Date, counts: Counts) {
  const windowEnd = new Date(now.getTime() + REMINDER_WINDOW_DAYS * 86_400_000);
  const expiring = await prisma.newPkgSubscription.findMany({
    where: { status: "ACTIVE", endDate: { gte: now, lte: windowEnd } },
    select: { companyId: true },
  });
  if (expiring.length === 0) return;

  // All ACTIVE packages of those companies, so a renewal or upgrade that
  // already continues an expiring package suppresses its reminder.
  const companySubscriptions = await prisma.newPkgSubscription.findMany({
    where: { status: "ACTIVE", companyId: { in: [...new Set(expiring.map((s) => s.companyId))] } },
    select: {
      id: true,
      companyId: true,
      status: true,
      marketplaces: true,
      startDate: true,
      endDate: true,
      planName: true,
      user: { select: { name: true, email: true } },
      company: { select: { displayName: true } },
    },
  });
  const candidates = selectNewPkgReminderCandidates(companySubscriptions, now);
  counts.checked += candidates.length;

  for (const subscription of candidates) {
    const renew = new URLSearchParams({ companyId: subscription.companyId });
    if (subscription.marketplaces[0]) renew.set("marketplace", subscription.marketplaces[0]);
    await sendReminder(
      {
        recipientEmail: subscription.user.email,
        userName: subscription.company.displayName || subscription.user.name || "Valued Subscriber",
        packageName: subscription.planName,
        endDate: subscription.endDate!,
        renewPath: `/mydashboard/seller/packages?${renew.toString()}`,
        claim: (milestoneDays) =>
          prisma.newPkgReminderDelivery.create({
            data: { subscriptionId: subscription.id, milestoneDays },
            select: { id: true },
          }),
        release: (id) => prisma.newPkgReminderDelivery.delete({ where: { id } }),
      },
      now,
      counts,
    );
  }
}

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

    const legacy: Counts = { checked: 0, sent: 0, skipped: 0, failed: 0 };
    const packageManager: Counts = { checked: 0, sent: 0, skipped: 0, failed: 0 };
    await remindLegacySubscriptions(now, legacy);
    await remindNewPkgSubscriptions(now, packageManager);

    const remindersFailed = legacy.failed + packageManager.failed;
    return NextResponse.json({
      success: remindersFailed === 0,
      subscriptionsChecked: legacy.checked + packageManager.checked,
      remindersSent: legacy.sent + packageManager.sent,
      remindersSkipped: legacy.skipped + packageManager.skipped,
      remindersFailed,
      bySystem: { legacy, packageManager },
    });
  } catch (error: unknown) {
    console.error("Error running subscription reminders cron:", error);
    return NextResponse.json(
      { success: false, error: "Subscription reminder run failed." },
      { status: 500 },
    );
  }
}
