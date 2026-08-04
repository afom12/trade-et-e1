import prisma from "@/lib/prisma";
import type { BusinessTrack, PackageTrack } from "@/app/generated/prisma/client";

/** Active listings a company may have without an admin-approved package. */
export const FREE_TIER_LISTING_CAP = 0;

export function mapBusinessTrackToPackageTrack(businessTrack: BusinessTrack): PackageTrack | null {
  if (businessTrack === "international_b2b") return "INTERNATIONAL_B2B";
  if (businessTrack === "local_ecommerce") return "LOCAL_B2B";
  return null;
}

export type CompanyAccessLevel = {
  hasActiveSubscription: boolean;
  packageName: string | null;
  maxListings: number;
  requestsRemaining: number | null;
  requestsExhausted: boolean;
  isFeaturedEligible: boolean;
  isVerifiedBadgeEligible: boolean;
  hasLeadAccess: boolean;
  hasAnalyticsAccess: boolean;
  hasPrioritySupport: boolean;
  hasMarketplaceVisibility: boolean;
  canPostProducts: boolean;
  canMessage: boolean;
  canViewCompanyProfiles: boolean;
  canReceiveInquiries: boolean;
  canRespondToDemands: boolean;
  hasCompanyProfileVisibility: boolean;
  maxTeamMembers: number;
};

/**
 * Resolves what a company is allowed to do in a given B2B service (track),
 * based on whether it has an ACTIVE or PENDING subscription.
 */
export async function getCompanyAccessLevel(
  companyId: string,
  track?: PackageTrack
): Promise<CompanyAccessLevel> {
  // 1. Look for an admin-approved (ACTIVE) subscription for the specified
  // track first. No payment gateway exists yet, so admin approval is the
  // sole access gate — a PENDING request must not grant access.
  let subscription = await prisma.userSubscription.findFirst({
    where: {
      companyId,
      status: "ACTIVE",
      endDate: { gte: new Date() },
      ...(track ? { package: { track, audience: "SELLER", isActive: true } } : { package: { audience: "SELLER", isActive: true } }),
    },
    include: { package: true },
    orderBy: { createdAt: "desc" },
  });

  // 2. Fallback: Check if company has ANY ACTIVE seller subscription
  if (!subscription) {
    subscription = await prisma.userSubscription.findFirst({
      where: {
        companyId,
        status: "ACTIVE",
        endDate: { gte: new Date() },
        package: { audience: "SELLER", isActive: true },
      },
      include: { package: true },
      orderBy: { createdAt: "desc" },
    });
  }

  if (!subscription) {
    return {
      hasActiveSubscription: false,
      packageName: null,
      maxListings: FREE_TIER_LISTING_CAP,
      requestsRemaining: null,
      requestsExhausted: false,
      isFeaturedEligible: false,
      isVerifiedBadgeEligible: false,
      hasLeadAccess: false,
      hasAnalyticsAccess: false,
      hasPrioritySupport: false,
      hasMarketplaceVisibility: false,
      canPostProducts: false,
      canMessage: false,
      canViewCompanyProfiles: false,
      canReceiveInquiries: false,
      canRespondToDemands: false,
      hasCompanyProfileVisibility: false,
      maxTeamMembers: 1,
    };
  }

  const requestsExhausted = subscription.requestsRemaining <= 0;

  return {
    hasActiveSubscription: true,
    packageName: subscription.package.name,
    maxListings: subscription.package.maxListings ?? 50,
    requestsRemaining: subscription.requestsRemaining,
    requestsExhausted,
    isFeaturedEligible: subscription.package.featuredListings ?? true,
    isVerifiedBadgeEligible: subscription.package.verifiedBadgeEligible ?? true,
    hasLeadAccess: (subscription.package.leadAccess ?? true) && !requestsExhausted,
    hasAnalyticsAccess: subscription.package.analyticsAccess ?? true,
    hasPrioritySupport: subscription.package.prioritySupport ?? true,
    hasMarketplaceVisibility: subscription.package.marketplaceVisibility ?? true,
    canPostProducts: subscription.package.sellerCanPostProducts ?? true,
    canMessage: subscription.package.sellerCanMessage ?? true,
    canViewCompanyProfiles: subscription.package.sellerCanViewProfiles ?? true,
    canReceiveInquiries: subscription.package.sellerCanReceiveInquiries ?? true,
    canRespondToDemands: subscription.package.sellerCanRespondDemands ?? true,
    hasCompanyProfileVisibility: subscription.package.companyProfileVisibility ?? true,
    maxTeamMembers: subscription.package.maxTeamMembers ?? 5,
  };
}
