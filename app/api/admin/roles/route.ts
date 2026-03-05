import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createRoleSchema, normalizeRoleCode } from "@/lib/validation/admin-role";

export async function POST(request: Request) {
  try {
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
    const parsed = createRoleSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const roleCode = normalizeRoleCode(parsed.data.code || parsed.data.name);

    if (!roleCode) {
      return NextResponse.json({ error: "Role code is required." }, { status: 400 });
    }

    const existingRole = await prisma.role.findUnique({
      where: { code: roleCode },
      select: { id: true },
    });

    if (existingRole) {
      return NextResponse.json({ error: "A role with this code already exists." }, { status: 409 });
    }

    const role = await prisma.role.create({
      data: {
        code: roleCode,
        name: parsed.data.name,
      },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });

    return NextResponse.json({ role }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json({ error: "A role with this code already exists." }, { status: 409 });
      }

      if (error.code === "P2021") {
        return NextResponse.json(
          { error: "Role table is missing in the database. Run Prisma migrations and retry." },
          { status: 500 }
        );
      }
    }

    if (error instanceof Prisma.PrismaClientValidationError) {
      return NextResponse.json({ error: "Invalid role data. Please check the form values." }, { status: 400 });
    }

    console.error("Create role failed:", error);

    if (process.env.NODE_ENV !== "production" && error instanceof Error && error.message) {
      return NextResponse.json({ error: `Failed to create role: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({ error: "Failed to create role." }, { status: 500 });
  }
}
