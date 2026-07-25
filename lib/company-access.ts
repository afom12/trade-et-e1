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
    };
  }

  return {
    hasActiveSubscription: true,
    packageName: subscription.package.name,
    maxListings: Number.MAX_SAFE_INTEGER,
    requestsRemaining: subscription.requestsRemaining,
    isFeaturedEligible: true,
  };
}
