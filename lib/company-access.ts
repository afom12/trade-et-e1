import prisma from "@/lib/prisma";
import type { BusinessTrack, PackageTrack } from "@/app/generated/prisma/client";
import { effectiveStatus, type ServiceCode } from "@/lib/new-pkgcontroller/policy";
import { resolveNewPkgTrackAccess, TRACK_MARKETPLACES } from "@/lib/new-pkgcontroller/legacy-access";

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
  /** When the package that grants this access ends; null when none or no expiry. */
  expiresAt: Date | null;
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
 * Access from live Package Manager subscriptions covering the track, mapped
 * onto the legacy access shape via the plan's service codes.
 */
async function getNewPkgTrackAccess(
  companyId: string,
  track?: PackageTrack
): Promise<CompanyAccessLevel | null> {
  const now = new Date();
  const rows = await prisma.newPkgSubscription.findMany({
    where: {
      companyId,
      status: "ACTIVE",
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gt: now } }],
    },
    select: { planName: true, marketplaces: true, services: true, maxListings: true, status: true, startDate: true, endDate: true },
    orderBy: { approvedAt: "desc" },
  });
  const live = rows.filter((row) => effectiveStatus(row, now) === "ACTIVE");
  const resolved = resolveNewPkgTrackAccess(live, track);
  if (!resolved) return null;

  const has = (...codes: ServiceCode[]) => codes.some((c) => resolved.services.has(c));
  return {
    hasActiveSubscription: true,
    packageName: resolved.packageName,
    maxListings: resolved.maxListings,
    expiresAt: resolved.expiresAt,
    // Package Manager plans have no request quota.
    requestsRemaining: null,
    requestsExhausted: false,
    isFeaturedEligible: has("FEATURED_PRODUCTS"),
    isVerifiedBadgeEligible: has("VERIFIED_BADGE"),
    hasLeadAccess: has("RECEIVE_INQUIRIES"),
    hasAnalyticsAccess: has("ANALYTICS", "ENHANCED_ANALYTICS", "ADVANCED_ANALYTICS"),
    hasPrioritySupport: has("PRIORITY_SUPPORT", "DEDICATED_ACCOUNT_SUPPORT"),
    // The plan's marketplaces are where its listings are shown.
    hasMarketplaceVisibility: true,
    canPostProducts: has("POST_PRODUCTS") && resolved.maxListings > 0,
    canMessage: has("RECEIVE_INQUIRIES"),
    canViewCompanyProfiles: has("BROWSE_MARKETPLACE", "BUYER_SUPPLIER_DISCOVERY", "B2B_MATCHMAKING"),
    canReceiveInquiries: has("RECEIVE_INQUIRIES"),
    canRespondToDemands: has("RFQ_ACCESS"),
    hasCompanyProfileVisibility: has("BUSINESS_PROFILE", "SHOP_PROFILE", "IMPORT_EXPORT_PROFILE"),
    maxTeamMembers: 5,
  };
}

/**
 * Resolves what a company is allowed to do in a given B2B service (track),
 * based on active, unexpired subscriptions covering the requested track.
 */
export async function getCompanyAccessLevel(
  companyId: string,
  track?: PackageTrack
): Promise<CompanyAccessLevel> {
  // Package Manager is authoritative when it has live access for this track.
  // A legacy subscription must not hide a newly approved repeat purchase.
  const newPkgAccess = await getNewPkgTrackAccess(companyId, track);
  if (newPkgAccess) return newPkgAccess;
  // Legacy fallback stays scoped to the requested track. Pending requests
  // never grant access.
  const subscription = await prisma.userSubscription.findFirst({
    where: {
      companyId,
      status: "ACTIVE",
      endDate: { gt: new Date() },
      ...(track ? { package: { track, audience: "SELLER", isActive: true } } : { package: { audience: "SELLER", isActive: true } }),
    },
    include: { package: true },
    orderBy: { createdAt: "desc" },
  });

  if (!subscription) {
    return {
      hasActiveSubscription: false,
      packageName: null,
      maxListings: FREE_TIER_LISTING_CAP,
      expiresAt: null,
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
    expiresAt: subscription.endDate,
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

export type CompanyTrackPackage = {
  id: string;
  name: string;
  /** Effective status: ACTIVE packages grant access; PENDING await payment/approval. */
  status: "ACTIVE" | "PENDING";
  maxListings: number;
  expiresAt: Date | null;
  marketplaces: string[];
};

/**
 * Every package the company holds for a track — legacy seller subscriptions
 * and Package Manager subscriptions — that is live or awaiting activation.
 * Display only; access decisions stay in getCompanyAccessLevel.
 */
export async function listCompanyTrackPackages(
  companyId: string,
  track: PackageTrack
): Promise<CompanyTrackPackage[]> {
  const now = new Date();
  const [legacy, newPkg] = await Promise.all([
    prisma.userSubscription.findMany({
      where: {
        companyId,
        status: { in: ["ACTIVE", "PENDING"] },
        package: { track, audience: "SELLER" },
      },
      select: { id: true, status: true, endDate: true, package: { select: { name: true, maxListings: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.newPkgSubscription.findMany({
      where: {
        companyId,
        status: { in: ["ACTIVE", "PENDING"] },
        marketplaces: { hasSome: TRACK_MARKETPLACES[track] },
      },
      select: { id: true, planName: true, status: true, startDate: true, endDate: true, maxListings: true, marketplaces: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const packages: CompanyTrackPackage[] = [];
  for (const s of legacy) {
    if (s.status === "ACTIVE" && s.endDate.getTime() <= now.getTime()) continue;
    packages.push({
      id: s.id,
      name: s.package.name,
      status: s.status === "ACTIVE" ? "ACTIVE" : "PENDING",
      maxListings: s.package.maxListings ?? 50,
      expiresAt: s.status === "ACTIVE" ? s.endDate : null,
      marketplaces: [track],
    });
  }
  for (const s of newPkg) {
    const status = effectiveStatus(s, now);
    if (status !== "ACTIVE" && status !== "PENDING") continue;
    packages.push({
      id: s.id,
      name: s.planName,
      status,
      maxListings: s.maxListings,
      expiresAt: status === "ACTIVE" ? s.endDate : null,
      marketplaces: s.marketplaces,
    });
  }
  // Active first, then by expiry (latest last-day first).
  return packages.sort((a, b) =>
    a.status !== b.status
      ? a.status === "ACTIVE" ? -1 : 1
      : (b.expiresAt?.getTime() ?? Number.MAX_SAFE_INTEGER) - (a.expiresAt?.getTime() ?? Number.MAX_SAFE_INTEGER)
  );
}
