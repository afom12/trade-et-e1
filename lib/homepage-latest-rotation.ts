/**
 * How the homepage "Recommended for you" products are chosen from the
 * products marked as latest (`isLatest`).
 *
 * - The newest `newestCount` always lead (they are also all that phones and
 *   tablets show, the first 12).
 * - A "discover" set of `discoverCount` more comes from deeper in the latest
 *   pool and rotates every hour, so returning visitors see different
 *   products instead of the same few looping.
 *
 * Pure and client-safe.
 */

export const HOMEPAGE_NEWEST_COUNT = 24;
export const HOMEPAGE_DISCOVER_COUNT = 24;
/** How many latest B2B products the discover set rotates through. */
export const HOMEPAGE_LATEST_POOL = 120;

const HOUR_MS = 3_600_000;

/** Keeps the first product of each name (case and spacing ignored). */
export function uniqueByName<T extends { productName?: string | null }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.productName?.trim().toLowerCase().replace(/\s+/g, " ");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * `count` consecutive items of `pool`, starting at a window that moves by
 * `count` every hour and wraps around. Deterministic for a given hour, so the
 * cached server render and every visitor in that hour agree.
 */
export function rotatingWindow<T>(pool: T[], count: number, now: number): T[] {
  if (pool.length <= count) return pool;
  const start = (Math.floor(now / HOUR_MS) * count) % pool.length;
  return Array.from({ length: count }, (_, i) => pool[(start + i) % pool.length]);
}

/** Newest first, then the hourly discover set, each tagged with its row. */
export function pickHomepageLatest<T extends { productName?: string | null }>(
  newestFirst: T[],
  now: number,
  newestCount = HOMEPAGE_NEWEST_COUNT,
  discoverCount = HOMEPAGE_DISCOVER_COUNT,
): Array<T & { latestGroup: "newest" | "discover" }> {
  const unique = uniqueByName(newestFirst);
  const newest = unique.slice(0, newestCount);
  const discover = rotatingWindow(unique.slice(newestCount), discoverCount, now);
  return [
    ...newest.map((item) => ({ ...item, latestGroup: "newest" as const })),
    ...discover.map((item) => ({ ...item, latestGroup: "discover" as const })),
  ];
}
