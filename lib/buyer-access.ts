import prisma from "@/lib/prisma";
import { getBuyerSupplierQuota, type BuyerSupplierQuota } from "@/lib/supplier-access";
import type { BusinessTrack, LeadSource, PackageTrack } from "@/app/generated/prisma/client";
import { isBuyerSubscriptionActive } from "@/lib/buyer-entitlement-policy";

/**
 * Buyer-side mirror of lib/company-access.ts.
 *
 * A buyer holds at most one ACTIVE buyer subscription per track, so the
 * account-wide allowances (RFQs, wishlist) take the most generous value across
 * whatever the buyer currently holds. Everything here is configured per package
 * from /dashboard/service-packages — nothing is hardcoded per feature.
 *
 * Supplier-unlock quota deliberately stays in lib/supplier-access.ts, which
 * owns the race-safe spend path; this module only reports it.
 */

/**
 * Allowances for a signed-in buyer holding no buyer package at all.
 *
 * Buyer features (posting demand, unlocking contact details, messaging) require an active buyer package.
 */
export const FREE_TIER_BUYER_RFQ_CAP = 0;
export const FREE_TIER_BUYER_SAVED_PRODUCTS_CAP = 0;

/** RFQ caps are a rolling window, not a calendar month. */
export const BUYER_RFQ_WINDOW_DAYS = 30;

/**
 * An RFQ/wishlist cap at or above this reads as "unlimited" and is not
 * enforced. Mirrors UNLIMITED_SUPPLIER_UNLOCKS in lib/supplier-access.ts so
 * every "∞" in the buyer UI means the same thing.
 */
export const UNLIMITED_THRESHOLD = 999;

/**
 * Sales-desk contact forms ("PACKAGE_UPGRADE") are how a buyer asks to *buy* a
 * package, so they must never be blocked by that same package's RFQ cap.
 */
export const METERED_RFQ_SOURCES: LeadSource[] = [
  "PRODUCT_INQUIRY",
  "SERVICE_REQUEST",
  "DIRECT_CONTACT",
];

export interface BuyerTrackEntitlement {
  track: PackageTrack;
  subscriptionId: string;
  status: "ACTIVE" | "PENDING";
  packageId: string;
  packageName: string;
  endDate: Date;
  /** Supplier contact unlocks on this track, owned by lib/supplier-access.ts. */
  quota: BuyerSupplierQuota;
  /** Whether the buyer may spend that quota themselves, or must ask the desk. */
  selfServeUnlock: boolean;
  canPostRequests: boolean;
  canSaveProducts: boolean;
  canViewSupplierProfiles: boolean;
  canUnlockSupplierContacts: boolean;
  canMessageSuppliers: boolean;
}

export interface BuyerAccessLevel {
  hasActivePackage: boolean;
  maxRfqs: number;
  rfqsUsed: number;
  rfqWindowDays: number;
  maxSavedProducts: number;
  savedProductsUsed: number;
  canPostRequests: boolean;
  canSaveProducts: boolean;
  canViewSupplierProfiles: boolean;
  canUnlockSupplierContacts: boolean;
  /** True when any active package lets the buyer unlock suppliers themselves. */
  selfServeUnlock: boolean;
  canMessageSuppliers: boolean;
  analyticsAccess: boolean;
  prioritySupport: boolean;
  /** ACTIVE and PENDING buyer subscriptions, newest first per track. */
  tracks: BuyerTrackEntitlement[];
}

export function rfqWindowStart(now = new Date()) {
  return new Date(now.getTime() - BUYER_RFQ_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

/**
 * How many metered sourcing requests this buyer has filed inside the rolling
 * window. Counts both private inquiries (Lead) and public demand posts
 * (BuyerDemand) — they are the same act of asking the market for something, so
 * one meter covers both and neither can be used to sidestep the other.
 */
export async function countBuyerRfqsInWindow(userId: string, now = new Date()) {
  const since = rfqWindowStart(now);
  const [leads, demands] = await Promise.all([
    prisma.lead.count({
      where: { userId, source: { in: METERED_RFQ_SOURCES }, createdAt: { gte: since } },
    }),
    prisma.buyerDemand.count({
      // Rejected posts don't count: the buyer shouldn't lose allowance to a
      // moderation decision they can't appeal.
      where: { userId, status: { not: "REJECTED" }, createdAt: { gte: since } },
    }),
  ]);
  return leads + demands;
}

export async function countBuyerTrackRfqsInWindow(
  userId: string,
  track: BusinessTrack,
  now = new Date()
) {
  const since = rfqWindowStart(now);
  const [leads, demands] = await Promise.all([
    prisma.lead.count({
      where: {
        userId,
        track,
        source: { in: METERED_RFQ_SOURCES },
        createdAt: { gte: since },
      },
    }),
    prisma.buyerDemand.count({
      where: {
        userId,
        track,
        status: { not: "REJECTED" },
        createdAt: { gte: since },
      },
    }),
  ]);
  return leads + demands;
}

export function countBuyerSavedProducts(userId: string) {
  return prisma.savedProduct.count({ where: { userId } });
}

/**
 * Resolves everything a buyer is currently entitled to. Callers that only need
 * one number should still go through here so the free-tier fallback and the
 * "best across active packages" rule stay in one place.
 */
export async function getBuyerAccessLevel(userId: string): Promise<BuyerAccessLevel> {
  const now = new Date();

  const [subscriptions, rfqsUsed, savedProductsUsed, intlQuota, localQuota] = await Promise.all([
    prisma.userSubscription.findMany({
      where: {
        userId,
        companyId: null,
        package: { audience: "BUYER", isActive: true },
        OR: [{ status: "PENDING" }, { status: "ACTIVE", endDate: { gte: now } }],
      },
      include: { package: true },
      orderBy: { createdAt: "desc" },
    }),
    countBuyerRfqsInWindow(userId, now),
    countBuyerSavedProducts(userId),
    getBuyerSupplierQuota(userId, "INTERNATIONAL_B2B"),
    getBuyerSupplierQuota(userId, "LOCAL_B2B"),
  ]);

  const quotaByTrack: Record<PackageTrack, BuyerSupplierQuota> = {
    INTERNATIONAL_B2B: intlQuota,
    LOCAL_B2B: localQuota,
  };

  const activeSubscriptions = subscriptions.filter((subscription) =>
    isBuyerSubscriptionActive(subscription, now)
  );

  // One entitlement row per track, preferring the ACTIVE subscription so a
  // pending upgrade never hides the package the buyer already paid for.
  const byTrack = new Map<PackageTrack, (typeof subscriptions)[number]>();
  for (const subscription of subscriptions) {
    const existing = byTrack.get(subscription.package.track);
    if (!existing || (existing.status !== "ACTIVE" && subscription.status === "ACTIVE")) {
      byTrack.set(subscription.package.track, subscription);
    }
  }

  const tracks: BuyerTrackEntitlement[] = [...byTrack.values()].map((subscription) => ({
    track: subscription.package.track,
    subscriptionId: subscription.id,
    status: subscription.status as "ACTIVE" | "PENDING",
    packageId: subscription.package.id,
    packageName: subscription.package.name,
    endDate: subscription.endDate,
    quota: quotaByTrack[subscription.package.track],
    selfServeUnlock: subscription.package.buyerSelfServeUnlock,
    canPostRequests: subscription.package.buyerCanPostRequests,
    canSaveProducts: subscription.package.buyerCanSaveProducts,
    canViewSupplierProfiles: subscription.package.buyerCanViewSupplierProfiles,
    canUnlockSupplierContacts: subscription.package.buyerCanUnlockSupplierContacts,
    canMessageSuppliers: subscription.package.buyerCanMessageSuppliers,
  }));

  const highest = (pick: (pkg: (typeof activeSubscriptions)[number]["package"]) => number, freeTier: number) =>
    activeSubscriptions.reduce((acc, s) => Math.max(acc, pick(s.package)), freeTier);

  return {
    hasActivePackage: activeSubscriptions.length > 0,
    maxRfqs: highest(
      (p) => (p.buyerCanPostRequests ? p.buyerMaxRfqs : 0),
      FREE_TIER_BUYER_RFQ_CAP
    ),
    rfqsUsed,
    rfqWindowDays: BUYER_RFQ_WINDOW_DAYS,
    maxSavedProducts: highest(
      (p) => (p.buyerCanSaveProducts ? p.buyerMaxSavedProducts : 0),
      FREE_TIER_BUYER_SAVED_PRODUCTS_CAP
    ),
    savedProductsUsed,
    canPostRequests: activeSubscriptions.some((s) => s.package.buyerCanPostRequests),
    canSaveProducts: activeSubscriptions.some((s) => s.package.buyerCanSaveProducts),
    canViewSupplierProfiles: activeSubscriptions.some(
      (s) => s.package.buyerCanViewSupplierProfiles
    ),
    canUnlockSupplierContacts: activeSubscriptions.some(
      (s) => s.package.buyerCanUnlockSupplierContacts
    ),
    selfServeUnlock: activeSubscriptions.some(
      (s) =>
        s.package.buyerCanUnlockSupplierContacts && s.package.buyerSelfServeUnlock
    ),
    canMessageSuppliers: activeSubscriptions.some((s) => s.package.buyerCanMessageSuppliers),
    analyticsAccess: activeSubscriptions.some((s) => s.package.analyticsAccess),
    prioritySupport: activeSubscriptions.some((s) => s.package.prioritySupport),
    tracks,
  };
}

export async function canBuyerMessageSuppliers(userId: string, track: BusinessTrack) {
  const packageTrack =
    track === "international_b2b"
      ? "INTERNATIONAL_B2B"
      : track === "local_ecommerce"
        ? "LOCAL_B2B"
        : null;
  if (!packageTrack) return false;

  const subscription = await prisma.userSubscription.findFirst({
    where: {
      userId,
      companyId: null,
      status: "ACTIVE",
      endDate: { gte: new Date() },
      package: {
        audience: "BUYER",
        track: packageTrack,
        buyerCanMessageSuppliers: true,
        isActive: true,
      },
    },
    select: { id: true },
  });
  return Boolean(subscription);
}

export async function canBuyerViewSupplierProfiles(
  userId: string,
  track: BusinessTrack
) {
  const packageTrack =
    track === "international_b2b"
      ? "INTERNATIONAL_B2B"
      : track === "local_ecommerce"
        ? "LOCAL_B2B"
        : null;
  if (!packageTrack) return false;

  const subscription = await prisma.userSubscription.findFirst({
    where: {
      userId,
      companyId: null,
      status: "ACTIVE",
      endDate: { gte: new Date() },
      package: {
        audience: "BUYER",
        track: packageTrack,
        buyerCanViewSupplierProfiles: true,
        isActive: true,
      },
    },
    select: { id: true },
  });
  return Boolean(subscription);
}

/**
 * True only when this buyer has live access to the requested marketplace.
 * Call this for track-bound features so a Local package cannot unlock an
 * International feature (or vice versa).
 */
export async function hasActiveBuyerPackageForTrack(
  userId: string,
  track: BusinessTrack
) {
  const packageTrack =
    track === "international_b2b"
      ? "INTERNATIONAL_B2B"
      : track === "local_ecommerce"
        ? "LOCAL_B2B"
        : null;
  if (!packageTrack) return false;

  const subscription = await prisma.userSubscription.findFirst({
    where: {
      userId,
      companyId: null,
      status: "ACTIVE",
      endDate: { gte: new Date() },
      package: { audience: "BUYER", track: packageTrack, isActive: true },
    },
    select: { id: true },
  });
  return Boolean(subscription);
}

export async function getBuyerTrackRfqAccess(
  userId: string,
  track: BusinessTrack
) {
  const packageTrack =
    track === "international_b2b"
      ? "INTERNATIONAL_B2B"
      : track === "local_ecommerce"
        ? "LOCAL_B2B"
        : null;
  if (!packageTrack) {
    return { hasActivePackage: false, maxRfqs: 0, rfqsUsed: 0 };
  }

  const now = new Date();
  const [subscription, rfqsUsed] = await Promise.all([
    prisma.userSubscription.findFirst({
      where: {
        userId,
        companyId: null,
        status: "ACTIVE",
        endDate: { gte: now },
        package: {
          audience: "BUYER",
          track: packageTrack,
          buyerCanPostRequests: true,
          isActive: true,
        },
      },
      select: { package: { select: { buyerMaxRfqs: true } } },
      orderBy: { endDate: "desc" },
    }),
    countBuyerTrackRfqsInWindow(userId, track, now),
  ]);

  return {
    hasActivePackage: Boolean(subscription),
    maxRfqs: subscription?.package.buyerMaxRfqs ?? FREE_TIER_BUYER_RFQ_CAP,
    rfqsUsed,
  };
}
