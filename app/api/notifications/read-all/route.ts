import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";

export async function PATCH() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  // Captured before the query runs so a notification created in the same
  // instant the user clicks "mark all read" isn't swept up by it.
  const requestStartedAt = new Date();

  const { count } = await prisma.notification.updateMany({
    where: { userId: session.user.id, readAt: null, createdAt: { lte: requestStartedAt } },
    data: { readAt: requestStartedAt },
  });

  return NextResponse.json({ updatedCount: count });
}
