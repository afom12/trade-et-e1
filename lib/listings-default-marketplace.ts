import type { Marketplace } from "@/lib/new-pkgcontroller/policy";

/**
 * Which marketplace tab My Listings opens on.
 *
 * - An explicit `?marketplace=` link (from a notice, a package page or a tab
 *   the seller picked) always wins.
 * - Otherwise the preferred tab, when the seller has products there.
 * - Otherwise the marketplace where the seller has the most products, so
 *   tapping "Listings" never lands on an empty tab while products exist
 *   elsewhere. Ties keep the order of `allowed`.
 * - With no products anywhere, the preferred tab.
 */
export function pickListingsMarketplace({
  explicit,
  preferred,
  allowed,
  counts,
}: {
  explicit?: string | null;
  preferred: Marketplace;
  allowed: readonly Marketplace[];
  counts: Partial<Record<Marketplace, number>>;
}): Marketplace {
  if (explicit && (allowed as readonly string[]).includes(explicit)) return explicit as Marketplace;
  if ((counts[preferred] ?? 0) > 0 && allowed.includes(preferred)) return preferred;
  let best: Marketplace | null = null;
  for (const marketplace of allowed) {
    const count = counts[marketplace] ?? 0;
    if (count > 0 && (best === null || count > (counts[best] ?? 0))) best = marketplace;
  }
  return best ?? preferred;
}
