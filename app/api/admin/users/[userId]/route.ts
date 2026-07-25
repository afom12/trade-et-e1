import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { updateUserSchema } from "@/lib/validation/admin-user";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { userId } = await context.params;
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = updateUserSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const userExists = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!userExists) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    return NextResponse.json({ success: true, user }, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
    }

    console.error("Update user failed:", error);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}
