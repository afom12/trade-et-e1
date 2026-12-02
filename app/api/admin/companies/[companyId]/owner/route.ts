import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { adminAssignCompanyOwnerSchema } from "@/lib/validation/admin-company";

export async function POST(
  request: Request,
  context: { params: Promise<{ companyId: string }> }
) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;
  const { companyId } = await context.params;
  const parsed = adminAssignCompanyOwnerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid registered account email." }, { status: 400 });
  }

  let user = await prisma.user.findFirst({
    where: { email: { equals: parsed.data.email, mode: "insensitive" } },
    select: { id: true, name: true, email: true },
  });
  let accountCreated = false;
  if (!user && !parsed.data.createAccount) {
    return NextResponse.json(
      { error: "No account uses this email yet. Choose Create account & send access link to invite this supplier securely." },
      { status: 404 }
    );
  }

  if (!user) {
    if (!parsed.data.name) {
      return NextResponse.json(
        { error: "Enter the supplier contact's name before creating an account." },
        { status: 400 },
      );
    }
    const requestHeaders = await headers();
    const generatedPassword = `${randomBytes(32).toString("base64url")}Aa1!`;
    const created = await auth.api.createUser({
      body: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: generatedPassword,
        role: "user",
      },
      headers: requestHeaders,
    });
    user = {
      id: created.user.id,
      name: created.user.name,
      email: created.user.email,
    };
    accountCreated = true;
  }

  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } });
  if (!company) return NextResponse.json({ error: "Company not found." }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    await tx.companyMember.upsert({
      where: { companyId_userId: { companyId, userId: user.id } },
      update: { role: "OWNER", status: "ACTIVE", invitedByUserId: authResult.session.user.id, joinedAt: new Date() },
      create: {
        companyId,
        userId: user.id,
        role: "OWNER",
        status: "ACTIVE",
        invitedByUserId: authResult.session.user.id,
        joinedAt: new Date(),
      },
    });
    const supplierRole = await tx.role.upsert({
      where: { code: "SUPPLIER" },
      update: {},
      create: { code: "SUPPLIER", name: "Supplier / Seller" },
    });
    await tx.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: supplierRole.id } },
      update: {},
      create: { userId: user.id, roleId: supplierRole.id },
    });
  });

  let accessLinkSent = false;
  if (parsed.data.sendAccessLink || accountCreated) {
    try {
      await auth.api.requestPasswordReset({
        body: {
          email: user.email,
          redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/sign-in`,
        },
      });
      accessLinkSent = true;
    } catch (error) {
      console.error("Failed to send supplier access setup link:", error);
    }
  }

  return NextResponse.json({
    success: true,
    owner: user,
    accountCreated,
    accessLinkSent,
  });
}
