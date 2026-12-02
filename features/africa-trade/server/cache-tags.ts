import { revalidateTag } from "next/cache";

/**
 * Cache tags owned by Africa Trade. Other modules should call
 * `revalidateAfricaTrade()` instead of reaching into these names.
 */
export const AFRICA_TRADE_CACHE_TAGS = {
  listings: "africa-trade-listings",
  suppliers: "africa-trade-suppliers",
} as const;

/** Legacy tags still read by the homepage's Africa strip and older loaders. */
const LEGACY_AFRICA_TAGS = ["africa-marketplace-products", "africa-catalog-products"] as const;

type CacheProfile = Parameters<typeof revalidateTag>[1];

/**
 * Invalidate every cached Africa Trade read (listings, details, suppliers).
 * Pass `{ expire: 0 }` when the change must be visible on the very next
 * request (e.g. a seller just posted), as the seller-post API does.
 */
export function revalidateAfricaTrade(profile: CacheProfile = "max") {
  for (const tag of [...Object.values(AFRICA_TRADE_CACHE_TAGS), ...LEGACY_AFRICA_TAGS]) {
    revalidateTag(tag, profile);
  }
}
