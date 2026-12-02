import { MARKETPLACE_TO_STREAM, SELLER_TRIAL_MARKETS_KEY } from "@/lib/seller-package-cart";
import { marketplaces, type Marketplace } from "@/lib/new-pkgcontroller/policy";
import {
  DEFAULT_TRIAL_SETTINGS,
  trialLengthLabel,
  trialPostsLabel,
  type TrialRule,
  type TrialSettings,
} from "@/lib/seller-trial";

/**
 * The free trial as a choice in the new-seller Sell journey.
 *
 * The trial is not a package: it adds nothing to the cart and nothing to pay.
 * Choosing it on a marketplace only lets the seller create their account
 * without paying. The trial itself applies to every new company, from its
 * creation date (lib/marketplace-posting-access.ts). Which marketplaces offer
 * it, and its length and posts, come from the admin's settings
 * (useTrialSettings in the browser, getTrialSettings on the server).
 *
 * The choice is stored under SELLER_TRIAL_MARKETS_KEY, which
 * clearSavedPackageCart() clears together with the cart.
 *
 * Client-safe: no server imports.
 */
export const TRIAL_CHOICE_ID = "free-trial";

export { SELLER_TRIAL_MARKETS_KEY };

const STREAM_TO_MARKETPLACE: Record<string, Marketplace> = Object.fromEntries(
  marketplaces.map((marketplace) => [MARKETPLACE_TO_STREAM[marketplace], marketplace]),
);

/** The trial for a Sell journey stream id (e.g. "local_market"), or null when it has none. */
export function trialRuleForStream(marketId: string, settings: TrialSettings = DEFAULT_TRIAL_SETTINGS): TrialRule | null {
  const marketplace = STREAM_TO_MARKETPLACE[marketId];
  if (!marketplace) return null;
  const rule = settings[marketplace];
  return rule.enabled ? rule : null;
}

export function isTrialStream(marketId: string, settings: TrialSettings = DEFAULT_TRIAL_SETTINGS): boolean {
  return trialRuleForStream(marketId, settings) !== null;
}

export const TRIAL_CARD_TITLE = "Free trial";

/** "5 free posts · 1 year · no payment needed" */
export function trialCardSummary(rule: TrialRule): string {
  return `${trialPostsLabel(rule.posts)} · ${trialLengthLabel(rule.days)} · no payment needed`;
}

export function trialCardDetail(rule: TrialRule): string {
  return `The trial lasts ${trialLengthLabel(rule.days)} from when your seller account is created. After that, choose a package to keep posting.`;
}

export function saveTrialMarkets(marketIds: readonly string[], settings: TrialSettings = DEFAULT_TRIAL_SETTINGS): void {
  try {
    const chosen = marketIds.filter((marketId) => isTrialStream(marketId, settings));
    if (chosen.length) localStorage.setItem(SELLER_TRIAL_MARKETS_KEY, JSON.stringify(chosen));
    else localStorage.removeItem(SELLER_TRIAL_MARKETS_KEY);
  } catch {
    // Storage unavailable: the seller can still pay for a package.
  }
}

/**
 * The trial marketplaces chosen in the Sell journey (journey stream ids).
 * Any known marketplace is kept here; the server decides whether its trial is
 * on when the account is created.
 */
export function readTrialMarkets(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(SELLER_TRIAL_MARKETS_KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === "string" && id in STREAM_TO_MARKETPLACE)
      : [];
  } catch {
    return [];
  }
}

/** Marketplace codes for journey stream ids, unknown ids dropped. */
export function marketplacesForStreams(marketIds: readonly string[]): Marketplace[] {
  return marketIds.flatMap((marketId) => (STREAM_TO_MARKETPLACE[marketId] ? [STREAM_TO_MARKETPLACE[marketId]] : []));
}
