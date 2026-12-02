import prisma from "@/lib/prisma";
import { adminNotificationRecord } from "@/features/notifications/server/notify";

export type PackageRequestNotice = {
  id: string;
  planName: string;
  requestedBy: string;
  createdAt: Date;
  source: "manager" | "legacy";
  cardCheckout?: boolean;
  /** Customer asked for a proforma invoice to pay by bank transfer. */
  bankTransfer?: boolean;
};

/** Opens Package Manager directly on the approval tab. */
export const PACKAGE_MANAGER_REQUESTS_LINK = "/dashboard/package-manager?tab=requests";

/** Alerts stored before the approval-tab link existed still open the approval tab. */
export function packageRequestLink(type: string, link: string | null) {
  return type === "PACKAGE_REQUEST_PENDING" && link === "/dashboard/package-manager"
    ? PACKAGE_MANAGER_REQUESTS_LINK
    : link;
}

/** Shared event key keeps recovered alerts and new request alerts identical. */
export function packageRequestNotification(request: PackageRequestNotice) {
  return {
    eventKey: `package-request:${request.source}:${request.id}`,
    type: "PACKAGE_REQUEST_PENDING" as const,
    title: `Package request: ${request.planName}`,
    body: `${request.requestedBy} — ${
      request.cardCheckout
        ? "card checkout started"
        : request.bankTransfer
          ? "bank transfer proforma issued, awaiting wire"
          : "awaiting approval"
    }`,
    link: request.source === "manager" ? PACKAGE_MANAGER_REQUESTS_LINK : "/dashboard/packages",
    createdAt: request.createdAt,
  };
}

/**
 * Recover pending requests submitted before notifications existed or before
 * this user became an admin. Stable primary keys preserve read state on polls.
 */
export async function recoverPendingPackageRequestAlerts(adminUserId: string): Promise<void> {
  const [managerRequests, legacyRequests] = await Promise.all([
    prisma.newPkgSubscription.findMany({
      where: { status: "PENDING" },
      select: { id: true, planName: true, createdAt: true, paymentMethod: true, user: { select: { name: true } } },
    }),
    prisma.userSubscription.findMany({
      where: { status: "PENDING" },
      select: { id: true, createdAt: true, package: { select: { name: true } }, user: { select: { name: true } } },
    }),
  ]);
  const alerts = [
    ...managerRequests.map(row => packageRequestNotification({
      ...row, source: "manager", requestedBy: row.user.name, cardCheckout: row.paymentMethod === "STRIPE",
    })),
    ...legacyRequests.map(row => packageRequestNotification({
      id: row.id, planName: row.package.name, createdAt: row.createdAt, source: "legacy", requestedBy: row.user.name,
    })),
  ];
  if (alerts.length) {
    await prisma.notification.createMany({
      data: alerts.map(alert => adminNotificationRecord(alert, adminUserId)),
      skipDuplicates: true,
    });
  }
}
