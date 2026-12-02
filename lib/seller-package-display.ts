import type { SellerTrialState } from "@/lib/seller-trial";
/**
 * Client-safe types and display logic for the Post Product marketplaces and
 * "My packages" panel. The data is loaded on the server by
 * lib/seller-package-overview.ts.
 */

/** Expired packages shown per marketplace; older ones stay on the Packages page. */
export const EXPIRED_PACKAGES_SHOWN = 3;
/** Highlight expiry this many days ahead. */
export const EXPIRY_WARNING_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Listing stores: B2bProduct (International track) and LocalProduct wholesale (Local track). */
export type SellerTrack = "INTERNATIONAL_B2B" | "LOCAL_B2B";

/** Package Manager marketplaces, in the order Post Product shows them. */
export const SELLER_MARKETPLACES = ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "LOCAL_B2B", "LOCAL_SHOP"] as const;
export type SellerMarketplace = (typeof SELLER_MARKETPLACES)[number];

/**
 * Where a marketplace's posts are stored. International, Africa and Global
 * share B2bProduct listings and one listing cap; Local B2B uses LocalProduct
 * wholesale listings. Local Market retail ads (null) are LocalProduct retail
 * ads with their own package-only allowance (lib/local-retail-access.ts).
 */
export const MARKETPLACE_TRACK: Record<SellerMarketplace, SellerTrack | null> = {
  INTERNATIONAL_B2B: "INTERNATIONAL_B2B",
  AFRICA_B2B: "INTERNATIONAL_B2B",
  GLOBAL_MARKET: "INTERNATIONAL_B2B",
  LOCAL_B2B: "LOCAL_B2B",
  LOCAL_SHOP: null,
};

/** `?tab=` value for each marketplace; "local"/"wholesale" are the legacy Local B2B values. */
export const MARKETPLACE_TAB: Record<SellerMarketplace, string> = {
  INTERNATIONAL_B2B: "international",
  AFRICA_B2B: "africa",
  GLOBAL_MARKET: "global",
  LOCAL_B2B: "local",
  LOCAL_SHOP: "retail",
};

export function marketplaceFromTab(tab: string | undefined): SellerMarketplace | null {
  if (tab === "wholesale") return "LOCAL_B2B";
  return SELLER_MARKETPLACES.find((marketplace) => MARKETPLACE_TAB[marketplace] === tab) ?? null;
}

export type SellerPackageStatus = "ACTIVE" | "PENDING" | "EXPIRED";

export type SellerPackageEntry = {
  id: string;
  name: string;
  status: SellerPackageStatus;
  maxListings: number;
  /** Last day (ACTIVE) or the day it ended (EXPIRED), formatted; null while PENDING or open-ended. */
  endsOn: string | null;
  /** Whole days until an ACTIVE package ends; null otherwise. */
  daysLeft: number | null;
  /** ISO end of an ACTIVE package, for scheduling a refresh; null otherwise. */
  endsAt: string | null;
};

/** A marketplace's free trial as the post page shows it (lib/seller-trial.ts). */
export type OverviewTrial = {
  status: SellerTrialState["status"];
  /** Formatted end of the trial window. */
  endsOn: string;
  daysLeft: number | null;
  /** Posts the trial gives on this marketplace. */
  posts: number;
};

export type SellerMarketplaceOverview = {
  marketplace: SellerMarketplace;
  track: SellerTrack | null;
  /** A live package with product posting covers this marketplace. */
  canPost: boolean;
  /** Live posts on this marketplace (APPROVED + PENDING). */
  used: number;
  /** Sum of the post limits of the live packages covering this marketplace. */
  maxListings: number;
  /** Posts left on this marketplace; 0 when posting is locked. */
  remaining: number;
  /** Latest end of the active packages covering this marketplace, formatted; null when none or open-ended. */
  expiresOn: string | null;
  daysLeft: number | null;
  packages: SellerPackageEntry[];
  /** Free trial state (International B2B, Africa Regional) when no package covers the marketplace; null otherwise. */
  trial: OverviewTrial | null;
};

export type PackageRow = {
  id: string;
  name: string;
  status: SellerPackageStatus;
  maxListings: number;
  endsAt: Date | null;
  marketplaces: string[];
};

/** Formats on the server so the server and browser render the same text. */
export const formatPackageDay = (date: Date) => date.toLocaleDateString("en-US", { dateStyle: "medium" });
export const daysUntil = (date: Date, now: Date) => Math.max(0, Math.ceil((date.getTime() - now.getTime()) / DAY_MS));

/**
 * Orders a marketplace's packages for display: active (latest end first),
 * then awaiting payment, then the most recently expired.
 */
export function orderSellerPackages(rows: PackageRow[], now = new Date(), expiredLimit = EXPIRED_PACKAGES_SHOWN): SellerPackageEntry[] {
  const rank: Record<SellerPackageStatus, number> = { ACTIVE: 0, PENDING: 1, EXPIRED: 2 };
  const byEndDesc = (a: PackageRow, b: PackageRow) =>
    (b.endsAt?.getTime() ?? Number.MAX_SAFE_INTEGER) - (a.endsAt?.getTime() ?? Number.MAX_SAFE_INTEGER);
  const sorted = [...rows].sort((a, b) => rank[a.status] - rank[b.status] || byEndDesc(a, b));
  const live = sorted.filter((row) => row.status !== "EXPIRED");
  const expired = sorted.filter((row) => row.status === "EXPIRED").slice(0, expiredLimit);
  return [...live, ...expired].map((row) => ({
    id: row.id,
    name: row.name,
    status: row.status,
    maxListings: row.maxListings,
    endsOn: row.status !== "PENDING" && row.endsAt ? formatPackageDay(row.endsAt) : null,
    daysLeft: row.status === "ACTIVE" && row.endsAt ? daysUntil(row.endsAt, now) : null,
    endsAt: row.status === "ACTIVE" && row.endsAt ? row.endsAt.toISOString() : null,
  }));
}

/** One marketplace's posting access (lib/marketplace-posting-access.ts). */
export type MarketplaceAccessInput = {
  canPost: boolean;
  used: number;
  maxListings: number;
  expiresAt: Date | null;
  trial?: SellerTrialState | null;
};

function overviewTrial(trial: SellerTrialState | null | undefined, now: Date): OverviewTrial | null {
  if (!trial) return null;
  return { status: trial.status, endsOn: formatPackageDay(trial.endsAt), daysLeft: daysUntil(trial.endsAt, now), posts: trial.posts };
}

/**
 * Splits a company's packages into per-marketplace overviews. Each marketplace
 * has its own post allowance, the same rule Package Manager uses: the sum of
 * the live packages covering it. Packages for other marketplaces never add to it.
 */
export function buildMarketplaceOverviews(
  rows: PackageRow[],
  access: Record<SellerMarketplace, MarketplaceAccessInput>,
  now = new Date(),
): SellerMarketplaceOverview[] {
  return SELLER_MARKETPLACES.map((marketplace) => {
    const own = access[marketplace];
    const canPost = own.canPost;
    const expiresAt = canPost ? own.expiresAt : null;
    return {
      marketplace,
      track: MARKETPLACE_TRACK[marketplace],
      canPost,
      used: own.used,
      maxListings: canPost ? own.maxListings : 0,
      remaining: canPost ? Math.max(0, own.maxListings - own.used) : 0,
      expiresOn: expiresAt ? formatPackageDay(expiresAt) : null,
      daysLeft: expiresAt ? daysUntil(expiresAt, now) : null,
      packages: orderSellerPackages(rows.filter((row) => row.marketplaces.includes(marketplace)), now),
      trial: overviewTrial(own.trial, now),
    };
  });
}
