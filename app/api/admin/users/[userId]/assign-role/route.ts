import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { assignRoleSchema } from "@/lib/validation/admin-user-role";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { userId } = await context.params;
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden. Admin access required." }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = assignRoleSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const [userExists, role] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      }),
      prisma.role.findUnique({
        where: { id: parsed.data.roleId },
        select: { id: true, code: true, name: true },
      }),
    ]);

    if (!userExists) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (!role) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.userRole.upsert({
        where: {
          userId_roleId: {
            userId,
            roleId: role.id,
          },
        },
        create: {
          userId,
          roleId: role.id,
        },
        update: {},
      });

      if (role.code === "ADMIN") {
        await tx.$executeRaw`UPDATE "user" SET "role" = 'admin' WHERE "id" = ${userId}`;
      }
    });

    return NextResponse.json({ success: true, role }, { status: 200 });
  } catch (error) {
    console.error("Assign role failed:", error);
    return NextResponse.json({ error: "Failed to assign role." }, { status: 500 });
  }
}
