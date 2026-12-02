import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { selectRoleSchema } from "@/lib/validation/select-role";

export async function POST(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json().catch(() => null);
    const parsed = selectRoleSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { role: selectedRoleCode } = parsed.data;

    // Find the Role record corresponding to this code in our database
    const roleRecord = await prisma.role.findFirst({
      where: {
        code: selectedRoleCode,
      },
      select: {
        id: true,
      },
    });

    if (!roleRecord) {
      // Auto-create the role in DB if it doesn't exist yet to maintain integrity
      const newRole = await prisma.role.create({
        data: {
          code: selectedRoleCode,
          name: selectedRoleCode === "BUYER" ? "Buyer / Customer" : "Supplier / Seller",
        },
        select: {
          id: true,
        },
      });
      
      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId,
            roleId: newRole.id,
          },
        },
        create: {
          userId,
          roleId: newRole.id,
        },
        update: {},
      });
    } else {
      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId,
            roleId: roleRecord.id,
          },
        },
        create: {
          userId,
          roleId: roleRecord.id,
        },
        update: {},
      });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Select role API failed:", error);
    return NextResponse.json({ error: "Failed to assign role choice." }, { status: 500 });
  }
}
