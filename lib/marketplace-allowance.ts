import type { Marketplace } from "@/lib/new-pkgcontroller/policy";
import { trialBlockMessage, type SellerTrialState } from "@/lib/seller-trial";

/**
 * Per-marketplace post allowance, the same rule Package Manager uses
 * (`getNewPkgAccess(companyId, marketplace).maxListings`): the sum of
 * `maxListings` of the company's live packages that cover the marketplace and
 * include product posting. A monthly plan with 2 posts gives exactly 2 posts
 * on its marketplace; packages for other marketplaces never add to it.
 *
 * The allowance is spent, not borrowed: every post made during the current
 * package term uses a slot for good (seller_post_usage ledger). Deleting or
 * archiving a post never gives its slot back; more posts need another package.
 * The term starts at the earliest start of the live covering packages, so a
 * package bought after the old ones ended starts a fresh allowance.
 *
 * Client-safe: no Prisma imports.
 */

export type AllowanceSubscription = {
  marketplaces: readonly string[];
  services: readonly string[];
  maxListings: number;
  /** null = no expiry. */
  endDate: Date | null;
  /** When the package started granting posts. */
  startDate: Date | null;
};

export type MarketplaceAllowance = {
  /** A live package with product posting covers this marketplace. */
  hasPackage: boolean;
  maxListings: number;
  /** When the last covering package ends; null when none or one has no expiry. */
  expiresAt: Date | null;
  /** Start of the current package term: posts from then on use the allowance. null when no package. */
  termStart: Date | null;
};

export const POSTING_SERVICE = "POST_PRODUCTS";

export function marketplaceAllowance(subscriptions: readonly AllowanceSubscription[], marketplace: Marketplace): MarketplaceAllowance {
  const covering = subscriptions.filter(
    (s) => s.marketplaces.includes(marketplace) && s.services.includes(POSTING_SERVICE),
  );
  if (covering.length === 0) return { hasPackage: false, maxListings: 0, expiresAt: null, termStart: null };
  const openEnded = covering.some((s) => s.endDate === null);
  const latest = openEnded ? null : new Date(Math.max(...covering.map((s) => s.endDate!.getTime())));
  return {
    hasPackage: true,
    maxListings: covering.reduce((sum, s) => sum + Math.max(0, s.maxListings), 0),
    expiresAt: latest,
    termStart: earliestStart(covering),
  };
}

function earliestStart(rows: readonly AllowanceSubscription[]): Date | null {
  const starts = rows.flatMap((row) => (row.startDate ? [row.startDate.getTime()] : []));
  return starts.length ? new Date(Math.min(...starts)) : null;
}

/** B2bProduct posts: the marketplaces a post can be made for. */
export const B2B_POST_MARKETPLACES = ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"] as const;
export type B2bPostMarketplace = (typeof B2B_POST_MARKETPLACES)[number];

export function isB2bPostMarketplace(value: unknown): value is B2bPostMarketplace {
  return typeof value === "string" && (B2B_POST_MARKETPLACES as readonly string[]).includes(value);
}

/**
 * The marketplace a B2bProduct post counts against. Posts made before posts
 * recorded their marketplace (empty array) count as International B2B.
 */
export function b2bPostMarketplace(row: { marketplaces: readonly string[] }): B2bPostMarketplace {
  const found = row.marketplaces.find(isB2bPostMarketplace);
  return found ?? "INTERNATIONAL_B2B";
}

export type MarketplacePostingAccess = {
  canPost: boolean;
  /** Slots used during the current package term, including posts later archived or deleted. */
  used: number;
  maxListings: number;
  remaining: number;
  expiresAt: Date | null;
  termStart: Date | null;
  /** Free trial when it is switched on and no package covers the marketplace (lib/seller-trial.ts). */
  trial: SellerTrialState | null;
};

export function postingAccess(
  allowance: MarketplaceAllowance,
  used: number,
  trial: SellerTrialState | null = null,
): MarketplacePostingAccess {
  const canPost = allowance.hasPackage && allowance.maxListings > 0;
  const maxListings = canPost ? allowance.maxListings : 0;
  return {
    canPost,
    used,
    maxListings,
    remaining: Math.max(0, maxListings - used),
    expiresAt: allowance.expiresAt,
    termStart: allowance.termStart,
    trial,
  };
}

const MARKETPLACE_NAME: Record<Marketplace, string> = {
  INTERNATIONAL_B2B: "International B2B",
  AFRICA_B2B: "Africa Regional",
  GLOBAL_MARKET: "Global Market",
  LOCAL_B2B: "Local B2B",
  LOCAL_SHOP: "Local Market",
};

/** Why a post on the marketplace is refused, or null when it is allowed. */
export function postingBlock(marketplace: Marketplace, access: MarketplacePostingAccess): { code: string; message: string } | null {
  const name = MARKETPLACE_NAME[marketplace];
  // A used or ended trial needs a package; the message says so plainly.
  if (access.trial && (!access.canPost || access.remaining <= 0)) {
    return { code: "PACKAGE_REQUIRED", message: trialBlockMessage(marketplace, access.trial) };
  }
  if (!access.canPost) {
    return {
      code: "PACKAGE_REQUIRED",
      message: `An active ${name} package is required to post on ${name}. Buy one from your seller Packages page.`,
    };
  }
  if (access.remaining <= 0) {
    return {
      code: "LISTING_LIMIT_REACHED",
      message: `You've used all ${access.maxListings} ${name} ${access.maxListings === 1 ? "post" : "posts"} in your current package. Deleting or archiving posts doesn't give posts back. Upgrade or buy another ${name} package to post more.`,
    };
  }
  return null;
}
