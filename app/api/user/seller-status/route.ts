import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ isSeller: false, isCompanyOwner: false, authenticated: false });
    }

    const userId = session.user.id;
    const userRole = (session.user as { role?: string }).role?.toUpperCase();

    // Check if user has explicit seller/supplier or admin role
    const hasSellerRole = userRole === "SELLER" || userRole === "SUPPLIER" || userRole === "ADMIN";

    // Check if user has registered company membership in database
    const companyMembership = await prisma.companyMember.findFirst({
      where: { userId, status: "ACTIVE" },
      select: { companyId: true, role: true },
    });

    // Check if user has assigned userRole in user_roles table
    const userRoleRecord = await prisma.userRole.findFirst({
      where: {
        userId,
        role: {
          code: { in: ["SELLER", "SUPPLIER", "ADMIN", "EXPORTER", "WHOLESALER"] },
        },
      },
      select: { userId: true, roleId: true },
    });

    const isSeller = Boolean(hasSellerRole || companyMembership || userRoleRecord);

    return NextResponse.json({
      authenticated: true,
      isSeller,
      hasCompany: Boolean(companyMembership),
      redirectUrl: isSeller ? "/mydashboard/seller/post-product" : null,
    });
  } catch (error) {
    console.error("Error checking seller status:", error);
    return NextResponse.json({ authenticated: false, isSeller: false }, { status: 500 });
  }
}
