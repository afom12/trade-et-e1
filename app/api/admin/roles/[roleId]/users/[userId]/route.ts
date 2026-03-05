import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    roleId: string;
    userId: string;
  }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { roleId, userId } = await context.params;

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

    const existing = await prisma.userRole.findUnique({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
      select: {
        role: {
          select: {
            code: true,
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Role assignment not found." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      if (existing.role.code === "ADMIN") {
        const totalAdminAssignments = await tx.userRole.count({
          where: {
            role: {
              code: "ADMIN",
            },
          },
        });

        if (totalAdminAssignments <= 1) {
          throw new Error("LAST_ADMIN_GUARD");
        }
      }

      await tx.userRole.delete({
        where: {
          userId_roleId: {
            userId,
            roleId,
          },
        },
      });

      if (existing.role.code === "ADMIN") {
        const hasOtherAdminRole = await tx.userRole.findFirst({
          where: {
            userId,
            role: {
              code: "ADMIN",
            },
          },
          select: { userId: true },
        });

        if (!hasOtherAdminRole) {
          await tx.$executeRaw`UPDATE "user" SET "role" = 'user' WHERE "id" = ${userId}`;
        }
      }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.message === "LAST_ADMIN_GUARD") {
      return NextResponse.json(
        { error: "At least one admin must remain. You cannot remove the last admin." },
        { status: 409 }
      );
    }

    console.error("Remove role assignment failed:", error);
    return NextResponse.json({ error: "Failed to remove role assignment." }, { status: 500 });
  }
}
