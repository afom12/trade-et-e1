import type { Prisma } from "@/app/generated/prisma/client";
import { SELLER_NOT_LOCKED } from "@/lib/company-lock";
import { africaSellerProductWhere } from "@/lib/marketplace-seller-where";

/**
 * Which Africa Trade listings the public may see.
 *
 * One place decides visibility for every page, the sitemap, the inquiry API
 * and related-product queries, so a listing can never be hidden on the
 * catalogue but reachable on its detail page (the bug the audit found in
 * `getAfricaProductDetail`, which used `findUnique` with no status filter).
 */

/**
 * `legacyId` prefix of the ten original sample products the old catalogue
 * loader auto-inserted on the first visit to an empty table (audit C2).
 *
 * Product-owner decision (2026-11-20): keep them visible, but always as
 * clearly labelled **sample listings**. Their stored seller names (which name
 * real-sounding companies) are never shown, inquiries about them go to the
 * TradeEthiopia trade desk, and they are excluded from the sitemap and search
 * indexing. The rows themselves are untouched. `sampleListingWhere` /
 * `excludeSampleListingsWhere` let a view include or exclude them.
 */
export const DEMO_LEGACY_ID_PREFIX = "africa-seed-";

export function isDemoLegacyId(legacyId: string | null | undefined): boolean {
  return typeof legacyId === "string" && legacyId.startsWith(DEMO_LEGACY_ID_PREFIX);
}

/** Matches the original sample listings. */
export const sampleListingWhere: Prisma.AfricaProductWhereInput = {
  legacyId: { startsWith: DEMO_LEGACY_ID_PREFIX },
};

/** Excludes the original sample listings (`legacyId` is nullable, so NULL rows are kept explicitly). */
export const excludeSampleListingsWhere: Prisma.AfricaProductWhereInput = {
  OR: [{ legacyId: null }, { NOT: sampleListingWhere }],
};

/** Admin-catalogue listings visible to the public (sample listings included, labelled in the UI). */
export function publicCatalogListingWhere(
  extra: Prisma.AfricaProductWhereInput = {},
): Prisma.AfricaProductWhereInput {
  return {
    AND: [
      extra,
      { status: "APPROVED" },
      // A catalogue entry linked to a supplier that an admin has suspended
      // disappears with the rest of that supplier's listings.
      SELLER_NOT_LOCKED,
    ],
  };
}

/** Seller posts visible on Africa Trade (live AFRICA_B2B package, approved, not locked). */
export function publicSellerListingWhere(
  extra: Prisma.B2bProductWhereInput = {},
  now = new Date(),
): Prisma.B2bProductWhereInput {
  return africaSellerProductWhere(extra, now);
}

/** Moderation status values an admin may set on a catalogue listing. */
export const ADMIN_LISTING_STATUSES = ["APPROVED", "PENDING", "REJECTED", "ARCHIVED"] as const;
export type AdminListingStatus = (typeof ADMIN_LISTING_STATUSES)[number];
