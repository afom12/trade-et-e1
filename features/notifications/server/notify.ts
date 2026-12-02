import prisma from "@/lib/prisma";
import { getActiveCompanyMemberUserIds } from "@/lib/company-membership";
import type { Prisma, NotificationType } from "@/app/generated/prisma/client";

export interface NotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
}

/**
 * Turns a caller-supplied event key into a stable per-user primary key, so the
 * same event delivered twice (e.g. a request and its later recovery) is skipped
 * by `skipDuplicates` instead of duplicated, and keeps its read state.
 */
export function adminNotificationRecord<T extends { eventKey: string }>(
  input: T,
  userId: string,
) {
  const { eventKey, ...data } = input;
  return { ...data, id: `${eventKey}:${userId}`, userId };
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

/** Persist admin alerts in the caller's transaction when delivery is required. */
export async function createAdminNotifications(
  db: Pick<Prisma.TransactionClient, "user" | "notification">,
  inputs: (Omit<NotificationInput, "userId"> & { eventKey?: string; createdAt?: Date })[],
): Promise<void> {
  if (inputs.length === 0) return;
  const envIds = (process.env.BETTER_AUTH_ADMIN_USER_IDS ?? "")
    .split(",").map(id => id.trim()).filter(Boolean);
  const admins = await db.user.findMany({
    where: { OR: [{ role: { equals: "admin", mode: "insensitive" } }, { id: { in: envIds } }] },
    select: { id: true },
  });
  if (admins.length === 0) return;
  await db.notification.createMany({
    data: inputs.flatMap(({ eventKey, ...input }) => admins.map(admin => eventKey
      ? adminNotificationRecord({ ...input, eventKey }, admin.id)
      : { ...input, userId: admin.id })),
    skipDuplicates: true,
  });
}

/** Best-effort fan-out for callers outside a business transaction. */
export function notifyAdmins(input: Omit<NotificationInput, "userId">): void {
  void createAdminNotifications(prisma, [input])
    .catch(err => console.error(`[notification:${input.type}] admin fan-out FAILED:`, err));
}
