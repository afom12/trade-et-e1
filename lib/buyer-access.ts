import prisma from "@/lib/prisma";
import { getBuyerSupplierQuota, type BuyerSupplierQuota } from "@/lib/supplier-access";
import type { LeadSource, PackageTrack } from "@/app/generated/prisma/client";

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
 * Posting demand is deliberately near-free: every RFQ is inventory sold to
 * sellers via their lead allowance, so throttling buyers throttles the
 * marketplace. Treat these as abuse ceilings, not as a reason to upgrade.
 */
export const FREE_TIER_BUYER_RFQ_CAP = 30;
export const FREE_TIER_BUYER_SAVED_PRODUCTS_CAP = 999;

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
}

export interface BuyerAccessLevel {
  hasActivePackage: boolean;
  maxRfqs: number;
  rfqsUsed: number;
  rfqWindowDays: number;
  maxSavedProducts: number;
  savedProductsUsed: number;
  /** True when any active package lets the buyer unlock suppliers themselves. */
  selfServeUnlock: boolean;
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
        package: { audience: "BUYER" },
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

  const activeSubscriptions = subscriptions.filter((s) => s.status === "ACTIVE");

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
  }));

  const highest = (pick: (pkg: (typeof activeSubscriptions)[number]["package"]) => number, freeTier: number) =>
    activeSubscriptions.reduce((acc, s) => Math.max(acc, pick(s.package)), freeTier);

  return {
    hasActivePackage: activeSubscriptions.length > 0,
    maxRfqs: highest((p) => p.buyerMaxRfqs, FREE_TIER_BUYER_RFQ_CAP),
    rfqsUsed,
    rfqWindowDays: BUYER_RFQ_WINDOW_DAYS,
    maxSavedProducts: highest((p) => p.buyerMaxSavedProducts, FREE_TIER_BUYER_SAVED_PRODUCTS_CAP),
    savedProductsUsed,
    selfServeUnlock: activeSubscriptions.some((s) => s.package.buyerSelfServeUnlock),
    analyticsAccess: activeSubscriptions.some((s) => s.package.analyticsAccess),
    prioritySupport: activeSubscriptions.some((s) => s.package.prioritySupport),
    tracks,
  };
}
