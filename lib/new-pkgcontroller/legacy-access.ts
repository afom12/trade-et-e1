import type { Marketplace, ServiceCode } from "./policy";

/** Legacy seller tracks; mirrors the PackageTrack enum without importing Prisma. */
export type LegacyPackageTrack = "INTERNATIONAL_B2B" | "LOCAL_B2B" | "LOCAL_SHOP" | "AFRICA_B2B" | "ALL_ACCESS";

/**
 * Package Manager marketplaces that unlock each legacy seller track. Same
 * grouping as the seller dashboard tabs: B2bProduct listings serve the
 * International/Africa/Global markets, LocalProduct listings the local ones.
 */
export const TRACK_MARKETPLACES: Record<LegacyPackageTrack, Marketplace[]> = {
  INTERNATIONAL_B2B: ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"],
  LOCAL_B2B: ["LOCAL_B2B", "LOCAL_SHOP"],
  // Kept in the PackageTrack enum for packages already stored with these tracks.
  LOCAL_SHOP: ["LOCAL_SHOP"],
  AFRICA_B2B: ["AFRICA_B2B"],
  ALL_ACCESS: ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET", "LOCAL_B2B", "LOCAL_SHOP"],
};

export type NewPkgActiveSubscription = {
  planName: string;
  marketplaces: string[];
  services: string[];
  maxListings: number;
  endDate: Date | null;
};

export type NewPkgTrackAccess = {
  packageName: string;
  /** Sum of the covering packages' allowances: paid packages stack. */
  maxListings: number;
  /** When the last covering package ends; null = one has no expiry. */
  expiresAt: Date | null;
  services: Set<ServiceCode>;
};

/**
 * Combines the company's live Package Manager subscriptions that cover the
 * track (any track when omitted). Returns null when none cover it.
 * Subscriptions must already be filtered to effective ACTIVE status.
 * Each package adds its listing allowance; when one ends, its share drops.
 */
export function resolveNewPkgTrackAccess(
  subscriptions: NewPkgActiveSubscription[],
  track?: LegacyPackageTrack
): NewPkgTrackAccess | null {
  const wanted: readonly string[] = track
    ? TRACK_MARKETPLACES[track]
    : [...TRACK_MARKETPLACES.INTERNATIONAL_B2B, ...TRACK_MARKETPLACES.LOCAL_B2B];
  const covering = subscriptions.filter((s) => s.marketplaces.some((m) => wanted.includes(m)));
  if (covering.length === 0) return null;

  // Named after the largest package; on a tie, the one that lasts longest
  // (null = no expiry).
  const lastsLonger = (a: Date | null, b: Date | null) => b !== null && (a === null || a > b);
  const primary = covering.reduce((best, s) =>
    s.maxListings > best.maxListings ||
    (s.maxListings === best.maxListings && lastsLonger(s.endDate, best.endDate))
      ? s
      : best
  );
  const latestEnd = covering.reduce<Date | null>(
    (end, s) => (lastsLonger(s.endDate, end) ? s.endDate : end),
    primary.endDate,
  );
  return {
    packageName: covering.length > 1 ? `${primary.planName} + ${covering.length - 1} more` : primary.planName,
    maxListings: covering.reduce((sum, s) => sum + Math.max(0, s.maxListings), 0),
    expiresAt: latestEnd,
    services: new Set(covering.flatMap((s) => s.services) as ServiceCode[]),
  };
}
