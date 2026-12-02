import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

import { buildAviationListingWhere, type AviationListingFilters } from "../aviation-listing-filters";

/**
 * Public listing fields only. Owner contact lives on the source submission and
 * is deliberately never selected here.
 */
export const publicAviationListingSelect = {
  id: true,
  title: true,
  category: true,
  country: true,
  dealType: true,
  priceLabel: true,
  imageUrl: true,
  summary: true,
} satisfies Prisma.AviationListingSelect;

export type PublicAviationListing = Prisma.AviationListingGetPayload<{ select: typeof publicAviationListingSelect }>;

export async function loadApprovedAviationListings(filters: AviationListingFilters) {
  return prisma.aviationListing.findMany({
    where: buildAviationListingWhere(filters),
    orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
    take: 60,
    select: publicAviationListingSelect,
  });
}

export async function loadApprovedAviationListing(id: string) {
  return prisma.aviationListing.findFirst({
    where: { id, status: "APPROVED" },
    select: publicAviationListingSelect,
  });
}
