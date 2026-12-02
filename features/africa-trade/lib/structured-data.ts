import type { AfricaListingDetail } from "../types";

/**
 * schema.org JSON-LD for a listing page. Built only from stated facts: there
 * is no aggregateRating or review (the platform has no verified reviews for
 * these listings), and an Offer is included only when the price has a known
 * currency and amount.
 */

const AVAILABILITY_SCHEMA: Record<string, string> = {
  IN_STOCK: "https://schema.org/InStock",
  MADE_TO_ORDER: "https://schema.org/PreOrder",
  SEASONAL: "https://schema.org/LimitedAvailability",
  OUT_OF_STOCK: "https://schema.org/OutOfStock",
};

export function siteOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL || "https://tradethiopia.com";
  try {
    return new URL(raw).origin;
  } catch {
    return "https://tradethiopia.com";
  }
}

function absolute(url: string, origin: string): string {
  return url.startsWith("/") ? `${origin}${url}` : url;
}

export function buildListingJsonLd(listing: AfricaListingDetail, origin = siteOrigin()) {
  const sellerName = listing.supplier?.displayName ?? listing.sellerLabel ?? null;
  const product: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    url: absolute(listing.href, origin),
    category: listing.categoryLabel,
    ...(listing.description ? { description: listing.description.slice(0, 5000) } : {}),
    ...(listing.media.length ? { image: listing.media.map((src) => absolute(src, origin)) } : {}),
    ...(listing.countryCode ? { countryOfOrigin: { "@type": "Country", name: listing.countryName } } : {}),
  };

  if (listing.price.amountMinor != null && listing.price.currency) {
    product.offers = {
      "@type": "Offer",
      price: (listing.price.amountMinor / 100).toFixed(2),
      priceCurrency: listing.price.currency,
      url: absolute(listing.href, origin),
      ...(listing.availability ? { availability: AVAILABILITY_SCHEMA[listing.availability] } : {}),
      ...(sellerName ? { seller: { "@type": "Organization", name: sellerName } } : {}),
    };
  }

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Africa Trade", item: `${origin}/marketplace/africa` },
      { "@type": "ListItem", position: 2, name: "Products", item: `${origin}/marketplace/africa/products` },
      {
        "@type": "ListItem",
        position: 3,
        name: listing.categoryLabel,
        item: `${origin}/marketplace/africa/products?category=${listing.categoryKey}`,
      },
      { "@type": "ListItem", position: 4, name: listing.title, item: absolute(listing.href, origin) },
    ],
  };

  return [product, breadcrumbs];
}
