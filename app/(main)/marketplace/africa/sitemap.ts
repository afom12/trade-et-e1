import type { MetadataRoute } from "next";
import { AFRICA_TRADE_CATEGORIES } from "@/features/africa-trade/data/categories";
import { ALL_AFRICAN_COUNTRIES } from "@/features/africa-trade/data/countries";
import { siteOrigin } from "@/features/africa-trade/lib/structured-data";
import { listPublicListingIdsForSitemap } from "@/features/africa-trade/server/listings";

/**
 * /marketplace/africa/sitemap.xml — Africa Trade's own sitemap. Lists only
 * publicly visible listings (same visibility policy as the pages), plus the
 * canonical category and country landing pages.
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin();
  const base = `${origin}/marketplace/africa`;

  const staticEntries: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/suppliers`, changeFrequency: "weekly", priority: 0.6 },
    ...AFRICA_TRADE_CATEGORIES.map((category) => ({
      url: `${base}/products?category=${category.key}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...ALL_AFRICAN_COUNTRIES.map((country) => ({
      url: `${base}/products?country=${country.code}`,
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  ];

  let listings: Array<{ id: string; updatedAt: Date }> = [];
  try {
    listings = await listPublicListingIdsForSitemap();
  } catch (error) {
    // A sitemap without listings is better than a failed sitemap.
    console.error("Africa Trade sitemap: listing query failed", error);
  }

  return [
    ...staticEntries,
    ...listings.map((listing) => ({
      url: `${base}/product/${encodeURIComponent(listing.id)}`,
      lastModified: listing.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
