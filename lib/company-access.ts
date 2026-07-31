import prisma from "@/lib/prisma";
import type { BusinessTrack, PackageTrack } from "@/app/generated/prisma/client";

/** Active listings a company may have without an admin-approved package. */
export const FREE_TIER_LISTING_CAP = 0;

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
  /** True when the package's lead allowance (maxRequests) has hit zero. */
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
      package: { track, audience: "SELLER", isActive: true },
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

  // The lead allowance is a hard cutoff: once it hits zero the package no
  // longer grants lead access, even though the subscription's time window
  // (endDate) hasn't expired. Listing/analytics/etc. entitlements stay tied
  // to endDate only — they aren't metered by requestsRemaining.
  const requestsExhausted = subscription.requestsRemaining <= 0;

  return {
    hasActiveSubscription: true,
    packageName: subscription.package.name,
    maxListings: subscription.package.maxListings,
    requestsRemaining: subscription.requestsRemaining,
    requestsExhausted,
    isFeaturedEligible: subscription.package.featuredListings,
    isVerifiedBadgeEligible: subscription.package.verifiedBadgeEligible,
    hasLeadAccess: subscription.package.leadAccess && !requestsExhausted,
    hasAnalyticsAccess: subscription.package.analyticsAccess,
    hasPrioritySupport: subscription.package.prioritySupport,
    hasMarketplaceVisibility: subscription.package.marketplaceVisibility,
    canPostProducts: subscription.package.sellerCanPostProducts,
    canMessage: subscription.package.sellerCanMessage,
    canViewCompanyProfiles: subscription.package.sellerCanViewProfiles,
    canReceiveInquiries: subscription.package.sellerCanReceiveInquiries,
    canRespondToDemands: subscription.package.sellerCanRespondDemands,
    hasCompanyProfileVisibility: subscription.package.companyProfileVisibility,
    maxTeamMembers: subscription.package.maxTeamMembers,
  };
}
