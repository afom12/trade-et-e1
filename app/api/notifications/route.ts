import { isAdminUser } from "@/lib/require-admin";
import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { getNotificationFeed, parseFeedLimit } from "@/features/notifications/server/feed";
import { packageRequestLink, recoverPendingPackageRequestAlerts } from "@/lib/new-pkgcontroller/request-notifications";

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const limit = parseFeedLimit(new URL(request.url).searchParams.get("limit"));

  if (isAdminUser(session.user)) await recoverPendingPackageRequestAlerts(session.user.id);

  const { notifications, unreadCount } = await getNotificationFeed(session.user.id, limit);

  return NextResponse.json({
    notifications: notifications.map(n => ({ ...n, link: packageRequestLink(n.type, n.link) })),
    unreadCount,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
