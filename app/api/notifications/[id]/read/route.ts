import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { markNotificationRead } from "@/features/notifications/server/feed";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(_request: Request, context: RouteContext) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { id } = await context.params;

  if (!(await markNotificationRead(session.user.id, id))) {
    return NextResponse.json({ error: "Notification not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
