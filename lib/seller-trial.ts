import type { MarketplaceAllowance } from "@/lib/marketplace-allowance";
import { marketplaces, type Marketplace } from "@/lib/new-pkgcontroller/policy";

/**
 * Free trial for new sellers. No card or payment is needed.
 *
 * - Admins set it per marketplace in Package Manager → Free trial: on or off,
 *   its length in days and its number of posts (lib/seller-trial-settings.ts).
 *   Marketplaces without saved settings use DEFAULT_TRIAL_SETTINGS.
 * - The trial only unlocks posting. Each marketplace has its own trial.
 * - The trial days start when the seller account (company) is created, so
 *   every company has exactly one trial window per marketplace. Settings are
 *   applied live, so a change reaches every seller, including those already
 *   in their trial.
 * - A marketplace's trial is only for companies that never had an approved
 *   package for that marketplace.
 * - When the trial posts are used, or the days are over, the company cannot
 *   post there again until it buys a Package Manager package. Its posts stay up.
 *
 * Client-safe: no Prisma imports.
 */
export type TrialMarketplace = Marketplace;

/** One marketplace's trial: whether it is offered, how long it lasts and how many posts it gives. */
export type TrialRule = { enabled: boolean; days: number; posts: number };
export type TrialSettings = Record<Marketplace, TrialRule>;

/** Bounds an admin can choose within. */
export const TRIAL_LIMITS = { minDays: 1, maxDays: 3650, minPosts: 1, maxPosts: 1000 } as const;

export const DEFAULT_TRIAL_DAYS = 365;
export const DEFAULT_TRIAL_POSTS = 5;

/** Used for every marketplace without saved settings, and if the settings table is missing. */
export const DEFAULT_TRIAL_SETTINGS: TrialSettings = {
  INTERNATIONAL_B2B: { enabled: true, days: DEFAULT_TRIAL_DAYS, posts: DEFAULT_TRIAL_POSTS },
  AFRICA_B2B: { enabled: true, days: DEFAULT_TRIAL_DAYS, posts: DEFAULT_TRIAL_POSTS },
  LOCAL_B2B: { enabled: true, days: DEFAULT_TRIAL_DAYS, posts: DEFAULT_TRIAL_POSTS },
  LOCAL_SHOP: { enabled: true, days: DEFAULT_TRIAL_DAYS, posts: DEFAULT_TRIAL_POSTS },
  GLOBAL_MARKET: { enabled: false, days: DEFAULT_TRIAL_DAYS, posts: DEFAULT_TRIAL_POSTS },
};

export function isValidTrialRule(rule: Partial<TrialRule> | null | undefined): rule is TrialRule {
  return (
    !!rule &&
    typeof rule.enabled === "boolean" &&
    Number.isInteger(rule.days) &&
    Number.isInteger(rule.posts) &&
    (rule.days as number) >= TRIAL_LIMITS.minDays &&
    (rule.days as number) <= TRIAL_LIMITS.maxDays &&
    (rule.posts as number) >= TRIAL_LIMITS.minPosts &&
    (rule.posts as number) <= TRIAL_LIMITS.maxPosts
  );
}

/** Saved rows over the defaults. Unknown marketplaces and invalid rows are ignored. */
export function normalizeTrialSettings(
  rows: ReadonlyArray<{ marketplace: string } & Partial<TrialRule>>,
): TrialSettings {
  const settings: TrialSettings = { ...DEFAULT_TRIAL_SETTINGS };
  for (const row of rows) {
    if (!(marketplaces as readonly string[]).includes(row.marketplace)) continue;
    const rule = { enabled: row.enabled, days: row.days, posts: row.posts };
    if (isValidTrialRule(rule)) settings[row.marketplace as Marketplace] = rule;
  }
  return settings;
}

/** Marketplaces whose trial is switched on. */
export function enabledTrialMarketplaces(settings: TrialSettings = DEFAULT_TRIAL_SETTINGS): Marketplace[] {
  return marketplaces.filter((marketplace) => settings[marketplace].enabled);
}

/** The trial length in words for seller-facing text, e.g. "1 year", "30 days". */
export function trialLengthLabel(days: number): string {
  if (days % 365 === 0) return days === 365 ? "1 year" : `${days / 365} years`;
  return days === 1 ? "1 day" : `${days} days`;
}

/** "5 free posts" / "1 free post". */
export function trialPostsLabel(posts: number): string {
  return `${posts} free ${posts === 1 ? "post" : "posts"}`;
}

const DAY_MS = 86_400_000;

const MARKETPLACE_NAME: Record<Marketplace, string> = {
  INTERNATIONAL_B2B: "International B2B",
  AFRICA_B2B: "Africa Regional",
  LOCAL_B2B: "Local B2B",
  LOCAL_SHOP: "Local Market",
  GLOBAL_MARKET: "Global Market",
};

export type SellerTrialState =
  /** Inside the trial days. */
  | { status: "ACTIVE"; startedAt: Date; endsAt: Date; posts: number }
  /** The trial days are over. */
  | { status: "ENDED"; startedAt: Date; endsAt: Date; posts: number };

export function trialEndsAt(startedAt: Date, days: number): Date {
  return new Date(startedAt.getTime() + days * DAY_MS);
}

/**
 * The trial state of a company on one marketplace, or null when it has no
 * trial there: the trial is switched off, or the company already had a
 * package for that marketplace.
 */
export function trialState(companyCreatedAt: Date, eligible: boolean, now: Date, rule: TrialRule): SellerTrialState | null {
  if (!eligible || !rule.enabled) return null;
  const endsAt = trialEndsAt(companyCreatedAt, rule.days);
  const status = now < endsAt ? "ACTIVE" : "ENDED";
  return { status, startedAt: companyCreatedAt, endsAt, posts: rule.posts };
}

/**
 * The posting allowance a trial gives, or null when it gives none. Posts are
 * counted from the trial start, so each trial post uses one of its slots.
 */
export function trialAllowance(state: SellerTrialState | null): MarketplaceAllowance | null {
  if (!state || state.status === "ENDED") return null;
  return { hasPackage: true, maxListings: state.posts, expiresAt: state.endsAt, termStart: state.startedAt };
}

/** Why a trial company cannot post, in words the seller sees. */
export function trialBlockMessage(marketplace: Marketplace, trial: Pick<SellerTrialState, "status" | "posts">): string {
  const name = MARKETPLACE_NAME[marketplace];
  const article = /^[aeiou]/i.test(name) ? "an" : "a";
  if (trial.status === "ENDED") {
    return `Your free ${name} trial has ended. Buy ${article} ${name} package from your seller Packages page to post. Your existing posts stay on the marketplace.`;
  }
  const many = trial.posts !== 1;
  return `You've used your free ${name} trial ${many ? "posts" : "post"}. Buy ${article} ${name} package from your seller Packages page to post more. Your trial ${many ? "posts stay" : "post stays"} on the marketplace.`;
}

/** One short line for the post page while trial posts are still unused. */
export function trialOfferText(marketplace: Marketplace, endsOn: string, posts: number): string {
  return `Free trial: ${posts} free ${MARKETPLACE_NAME[marketplace]} ${posts === 1 ? "post" : "posts"}, no payment needed. Your trial ends on ${endsOn}.`;
}
