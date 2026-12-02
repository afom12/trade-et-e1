import { describePrice } from "./money";
import { sampleImageFor } from "./sample-image";
import type { AfricaListingCard } from "../types";

/** Public, display-only facts about a listing, as stored by "Recently viewed" / "Compare". */
export function toListingSnapshot(listing: AfricaListingCard) {
  return {
    key: `${listing.source}:${listing.id}`,
    id: listing.id,
    source: listing.source,
    href: listing.href,
    title: listing.title,
    image: listing.image,
    /** Stand-in for tiny thumbnails (tray, recently viewed) when there is no real image. */
    sampleImage: listing.image ? null : sampleImageFor(listing.title, listing.categoryKey),
    priceText: describePrice(listing.price),
    countryCode: listing.countryCode,
    countryName: listing.countryName,
    categoryLabel: listing.categoryLabel,
    supplierName: listing.isSample ? null : listing.supplier?.displayName ?? listing.sellerLabel ?? null,
  };
}
