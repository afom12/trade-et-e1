import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { resolveUserBuyerStatus } from "@/lib/buyer-entitlement-policy";
import { unclaimedOnboardingResumePath } from "@/lib/payments/chapa";
import { unclaimedArifpayOnboardingResumePath } from "@/lib/payments/arifpay";

export async function GET() {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json({
        isSeller: false,
        isBuyer: false,
        isCompanyOwner: false,
        authenticated: false,
      });
    }

    const userId = session.user.id;
    const userRole = (session.user as { role?: string }).role?.toUpperCase();

    // Check if user has explicit seller/supplier or admin role
    const hasSellerRole = userRole === "SELLER" || userRole === "SUPPLIER" || userRole === "ADMIN";

    // Independent lookups: run them together so Sell opens without waiting
    // on several sequential database trips.
    const [companyMembership, userRoleRecord, buyerRoleRecord, buyerSubscription] = await Promise.all([
      // Registered company membership
      prisma.companyMember.findFirst({
        where: { userId, status: "ACTIVE" },
        select: { companyId: true, role: true },
      }),
      // Assigned seller/admin role in user_roles
      prisma.userRole.findFirst({
        where: {
          userId,
          role: {
            code: { in: ["SELLER", "SUPPLIER", "ADMIN", "EXPORTER", "WHOLESALER"] },
          },
        },
        select: { userId: true, roleId: true },
      }),
      // Explicit buyer role
      prisma.userRole.findFirst({
        where: {
          userId,
          role: { code: "BUYER" },
        },
        select: { userId: true, roleId: true },
      }),
      // Buyer subscription
      prisma.userSubscription.findFirst({
        where: {
          userId,
          package: { audience: "BUYER" },
        },
        select: { id: true },
      }),
    ]);

    const isSeller = Boolean(hasSellerRole || companyMembership || userRoleRecord);

    const isBuyer = resolveUserBuyerStatus({
      authenticated: true,
      userRole,
      hasBuyerRoleRecord: Boolean(buyerRoleRecord),
      hasBuyerSubscription: Boolean(buyerSubscription),
      isSeller,
    });

    // Paid for seller packages but has no company yet: resume business
    // details instead of offering the same packages again.
    const onboardingResumePath = companyMembership
      ? null
      : await unclaimedOnboardingResumePath(userId).then(path => path ?? unclaimedArifpayOnboardingResumePath(userId)).catch((error) => {
          console.warn("Unclaimed onboarding payment check failed:", error);
          return null;
        });

    return NextResponse.json({
      authenticated: true,
      isSeller,
      isBuyer,
      hasCompany: Boolean(companyMembership),
      onboardingResumePath,
      redirectUrl: isSeller ? "/mydashboard/seller/post-product" : null,
    });
  } catch (error) {
    console.error("Error checking seller status:", error);
    return NextResponse.json({ authenticated: false, isSeller: false, isBuyer: false }, { status: 500 });
  }
}

