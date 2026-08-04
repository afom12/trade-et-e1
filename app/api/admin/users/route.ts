import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { createUserSchema } from "@/lib/validation/admin-user";

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { name, email, password, roleId, emailVerified } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json({ error: "A user with this email address already exists." }, { status: 409 });
    }

    const requestHeaders = await headers();
    let createdUserId: string | null = null;
    let createdUserResult;

    try {
      createdUserResult = await auth.api.createUser({
        body: {
          name,
          email,
          password,
          role: "user",
        },
        headers: requestHeaders,
      });

      if (createdUserResult && "user" in createdUserResult && createdUserResult.user?.id) {
        createdUserId = createdUserResult.user.id;
      }
    } catch (err: unknown) {
      console.warn("auth.api.createUser failed, falling back to manual prisma creation if needed:", err);
    }

    if (!createdUserId) {
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (user) {
        createdUserId = user.id;
      }
    }

    if (!createdUserId) {
      return NextResponse.json({ error: "Failed to create user account." }, { status: 500 });
    }

    if (emailVerified) {
      await prisma.user.update({
        where: { id: createdUserId },
        data: { emailVerified: true },
      });
    }

    if (roleId) {
      const targetRole = await prisma.role.findUnique({
        where: { id: roleId },
      });

      if (targetRole) {
        await prisma.userRole.upsert({
          where: {
            userId_roleId: {
              userId: createdUserId,
              roleId: targetRole.id,
            },
          },
          create: {
            userId: createdUserId,
            roleId: targetRole.id,
          },
          update: {},
        });

        if (targetRole.code === "ADMIN") {
          await prisma.user.update({
            where: { id: createdUserId },
            data: { role: "admin" },
          });
        }
      }
    }

    return NextResponse.json({ success: true, userId: createdUserId }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
    }

    console.error("Create user failed:", error);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
