import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { markAllNotificationsRead } from "@/features/notifications/server/feed";

export async function PATCH() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const updatedCount = await markAllNotificationsRead(session.user.id);

  return NextResponse.json({ updatedCount });
}
