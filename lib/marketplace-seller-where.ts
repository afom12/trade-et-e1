import type { Prisma } from "@/app/generated/prisma/client";
import { SELLER_NOT_LOCKED } from "@/lib/company-lock";

/**
 * Pure Prisma filters for seller posts shown on package-gated marketplaces.
 * Kept free of the Prisma client import so policy code and unit tests can use
 * them; `lib/africa-seller-products.ts` re-exports them for existing callers.
 */

/**
 * Seller posts made under an Africa B2B package are stored as B2bProduct
 * rows (the package unlocks the International posting track). They belong on
 * the Africa marketplace while the company holds a live package covering
 * AFRICA_B2B, alongside the admin-managed AfricaProduct catalog.
 */
export function africaSellerProductWhere(
  extra: Prisma.B2bProductWhereInput = {},
  now = new Date(),
): Prisma.B2bProductWhereInput {
  return marketplaceSellerProductWhere("AFRICA_B2B", extra, now);
}

/**
 * Posts made for a marketplace. Posts made before posts recorded their
 * marketplace (empty array) keep showing where they did before.
 */
export function b2bPostMarketplaceWhere(marketplace: "INTERNATIONAL_B2B" | "AFRICA_B2B" | "GLOBAL_MARKET"): Prisma.B2bProductWhereInput {
  return { OR: [{ marketplaces: { has: marketplace } }, { marketplaces: { isEmpty: true } }] };
}

/**
 * Approved posts made for the marketplace (Africa or Global), shown while the
 * company holds a live package for it.
 */
export function marketplaceSellerProductWhere(
  marketplace: "AFRICA_B2B" | "GLOBAL_MARKET",
  extra: Prisma.B2bProductWhereInput = {},
  now = new Date(),
): Prisma.B2bProductWhereInput {
  return {
    ...extra,
    // Keep any AND the caller passed.
    AND: [...(Array.isArray(extra.AND) ? extra.AND : extra.AND ? [extra.AND] : []), b2bPostMarketplaceWhere(marketplace), SELLER_NOT_LOCKED],
    status: "APPROVED",
    company: marketplaceCompanyWhere(marketplace, now),
  };
}

/**
 * Companies holding a live package for the marketplace — the company half of
 * marketplaceSellerProductWhere, shared with the PostgreSQL search engine so
 * both apply exactly the same rule (combine with SELLER_NOT_LOCKED).
 */
export function marketplaceCompanyWhere(
  marketplace: "AFRICA_B2B" | "GLOBAL_MARKET",
  now = new Date(),
): Prisma.CompanyWhereInput {
  return {
    newPkgSubscriptions: {
      some: {
        status: "ACTIVE",
        marketplaces: { has: marketplace },
        startDate: { lte: now },
        OR: [{ endDate: null }, { endDate: { gt: now } }],
      },
    },
  };
}
