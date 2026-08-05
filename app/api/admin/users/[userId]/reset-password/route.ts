import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { resetPasswordSchema } from "@/lib/validation/admin-user";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { userId } = await context.params;
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const userExists = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    });

    if (!userExists) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const requestHeaders = await headers();

    try {
      await auth.api.setUserPassword({
        body: {
          userId,
          newPassword: parsed.data.newPassword,
        },
        headers: requestHeaders,
      });
    } catch (err: unknown) {
      console.error("auth.api.setUserPassword failed:", err);
      return NextResponse.json({ error: "Failed to set user password via Auth service." }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: `Password updated for ${userExists.name}.` }, { status: 200 });
  } catch (error: unknown) {
    console.error("Reset password failed:", error);
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
