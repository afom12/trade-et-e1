import prisma from "@/lib/prisma";
import { getActiveCompanyMemberUserIds } from "@/lib/company-membership";
import type { NotificationType } from "@/app/generated/prisma/client";

export interface NotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
}

/**
 * Fire-and-forget, matching `sendTransactionalEmail`'s contract (lib/email/send.ts):
 * callers never await this, a failure here must never block or fail the real
 * business operation it's attached to.
 */
export function createNotification(input: NotificationInput): void {
  if (!input.userId) return;
  void prisma.notification
    .create({ data: input })
    .catch((err) => console.error(`[notification:${input.type}] FAILED:`, err));
}

/** Fans the same notification out to every ACTIVE member of a company. */
export function notifyCompanyMembers(
  companyId: string,
  input: Omit<NotificationInput, "userId">
): void {
  void (async () => {
    const userIds = await getActiveCompanyMemberUserIds(companyId);
    if (userIds.length === 0) return;
    await prisma.notification.createMany({
      data: userIds.map((userId) => ({ ...input, userId })),
    });
  })().catch((err) => console.error(`[notification:${input.type}] company fan-out FAILED:`, err));
}

/** Fans the same notification out to every platform admin. */
export function notifyAdmins(input: Omit<NotificationInput, "userId">): void {
  void (async () => {
    const envIds = (process.env.BETTER_AUTH_ADMIN_USER_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    const admins = await prisma.user.findMany({
      where: {
        OR: [{ role: { equals: "admin", mode: "insensitive" } }, { id: { in: envIds } }],
      },
      select: { id: true },
    });
    if (admins.length === 0) return;

    await prisma.notification.createMany({
      data: admins.map((admin) => ({ ...input, userId: admin.id })),
    });
  })().catch((err) => console.error(`[notification:${input.type}] admin fan-out FAILED:`, err));
}
