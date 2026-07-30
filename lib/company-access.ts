import prisma from "@/lib/prisma";
import type { BusinessTrack, PackageTrack } from "@/app/generated/prisma/client";

/** Active listings a company may have without an admin-approved package. */
export const FREE_TIER_LISTING_CAP = 5;

/**
 * Local B2B (wholesale) isn't a distinct Company.businessTrack yet — it lives
 * inside the "local_ecommerce" track (see LocalProduct.track). International
 * B2B maps 1:1. "global" companies don't participate in either package
 * catalog.
 */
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
  isFeaturedEligible: boolean;
  isVerifiedBadgeEligible: boolean;
  hasLeadAccess: boolean;
  hasAnalyticsAccess: boolean;
  hasPrioritySupport: boolean;
  hasMarketplaceVisibility: boolean;
  maxTeamMembers: number;
};

/**
 * Resolves what a company is allowed to do in a given B2B service (track),
 * based on whether it has an admin-approved (ACTIVE) subscription for that
 * track. No payment gateway exists yet, so this is the sole access gate.
 */
export async function getCompanyAccessLevel(
  companyId: string,
  track: PackageTrack
): Promise<CompanyAccessLevel> {
  const subscription = await prisma.userSubscription.findFirst({
    where: {
      companyId,
      status: "ACTIVE",
      endDate: { gte: new Date() },
      package: { track },
    },
    include: { package: true },
    orderBy: { endDate: "desc" },
  });

  if (!subscription) {
    return {
      hasActiveSubscription: false,
      packageName: null,
      maxListings: FREE_TIER_LISTING_CAP,
      requestsRemaining: null,
      isFeaturedEligible: false,
      isVerifiedBadgeEligible: false,
      hasLeadAccess: false,
      hasAnalyticsAccess: false,
      hasPrioritySupport: false,
      hasMarketplaceVisibility: true,
      maxTeamMembers: 1,
    };
  }

  return {
    hasActiveSubscription: true,
    packageName: subscription.package.name,
    maxListings: subscription.package.maxListings,
    requestsRemaining: subscription.requestsRemaining,
    isFeaturedEligible: subscription.package.featuredListings,
    isVerifiedBadgeEligible: subscription.package.verifiedBadgeEligible,
    hasLeadAccess: subscription.package.leadAccess,
    hasAnalyticsAccess: subscription.package.analyticsAccess,
    hasPrioritySupport: subscription.package.prioritySupport,
    hasMarketplaceVisibility: subscription.package.marketplaceVisibility,
    maxTeamMembers: subscription.package.maxTeamMembers,
  };
}
