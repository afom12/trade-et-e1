import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { bulkUserActionSchema } from "@/lib/validation/admin-user";

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const currentUserId = authResult.session.user.id;
    const body = await request.json().catch(() => null);
    const parsed = bulkUserActionSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { userIds, action } = parsed.data;

    // Filter out current admin user from target list for safety
    const targetUserIds = userIds.filter((id) => id !== currentUserId);

    if (targetUserIds.length === 0) {
      return NextResponse.json({ error: "Cannot perform bulk actions on your own active admin account." }, { status: 400 });
    }

    let affectedCount = 0;

    if (action === "activate") {
      const result = await prisma.user.updateMany({
        where: { id: { in: targetUserIds } },
        data: {
          banned: false,
          banReason: null,
          banExpires: null,
        },
      });
      affectedCount = result.count;
    } else if (action === "deactivate") {
      const result = await prisma.user.updateMany({
        where: { id: { in: targetUserIds } },
        data: {
          banned: true,
          banReason: "Bulk deactivated by admin",
        },
      });
      affectedCount = result.count;
    } else if (action === "delete") {
      const result = await prisma.user.deleteMany({
        where: { id: { in: targetUserIds } },
      });
      affectedCount = result.count;
    }

    const actionLabel = action === "activate" ? "activated" : action === "deactivate" ? "deactivated" : "deleted";

    return NextResponse.json(
      {
        success: true,
        count: affectedCount,
        message: `Successfully ${actionLabel} ${affectedCount} user account(s).`,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Bulk user action failed:", error);
    return NextResponse.json({ error: "Failed to execute bulk user action." }, { status: 500 });
  }
}
