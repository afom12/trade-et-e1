import prisma from "@/lib/prisma";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

/** Clamps the `?limit=` query param to a sane page size. */
export function parseFeedLimit(raw: string | null): number {
  const limit = Number(raw);
  return Number.isFinite(limit) && limit > 0 ? Math.min(limit, MAX_LIMIT) : DEFAULT_LIMIT;
}

/** Newest-first page of a user's notifications plus their total unread count. */
export async function getNotificationFeed(userId: string, limit: number) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.notification.count({
      where: { userId, readAt: null },
    }),
  ]);
  return { notifications, unreadCount };
}

/** Returns false when the notification doesn't exist or isn't the user's. */
export async function markNotificationRead(userId: string, id: string): Promise<boolean> {
  // No `readAt: null` filter — re-marking an already-read notification (e.g. a
  // second click) should succeed idempotently rather than 404.
  const { count } = await prisma.notification.updateMany({
    where: { id, userId },
    data: { readAt: new Date() },
  });
  return count > 0;
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  // Captured before the query runs so a notification created in the same
  // instant the user clicks "mark all read" isn't swept up by it.
  const requestStartedAt = new Date();
  const { count } = await prisma.notification.updateMany({
    where: { userId, readAt: null, createdAt: { lte: requestStartedAt } },
    data: { readAt: requestStartedAt },
  });
  return count;
}
