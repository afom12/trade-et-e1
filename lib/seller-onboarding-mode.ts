import type { z } from "zod";
import { businessTrackSchema } from "@/lib/validation/company-onboarding";

export const sellerMarketIds = ["local_market", "local_b2b", "africa_regional", "international_b2b", "global_market"] as const;
export type SellerMarketId = (typeof sellerMarketIds)[number];
export type SellerOnboardingMode = "local" | "global" | "combined";
type BusinessTrack = z.infer<typeof businessTrackSchema>;

const localMarkets = new Set<SellerMarketId>(["local_market", "local_b2b"]);
const globalMarkets = new Set<SellerMarketId>(["africa_regional", "international_b2b", "global_market"]);

export function normalizeSellerMarkets(values: readonly string[], fallback: SellerMarketId): SellerMarketId[] {
  const allowed = new Set<string>(sellerMarketIds);
  const normalized = [...new Set(values.filter((value): value is SellerMarketId => allowed.has(value)))];
  return normalized.length ? normalized : [fallback];
}

export function resolveSellerOnboardingMode(markets: readonly SellerMarketId[]): SellerOnboardingMode {
  const hasLocal = markets.some(market => localMarkets.has(market));
  const hasGlobal = markets.some(market => globalMarkets.has(market));
  return hasLocal && hasGlobal ? "combined" : hasGlobal ? "global" : "local";
}

export function onboardingBusinessTrack(mode: SellerOnboardingMode): BusinessTrack {
  return mode === "local" ? "local_ecommerce" : mode === "global" ? "international_b2b" : "global";
}

export function parseOnboardingMarkets(streams: string | undefined, fallback: SellerMarketId): SellerMarketId[] {
  return normalizeSellerMarkets(streams?.split(",") ?? [], fallback);
}
