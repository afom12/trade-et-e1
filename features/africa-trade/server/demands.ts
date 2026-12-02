import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { publicDemandWhere } from "@/lib/demand-access";
import { countryName } from "../data/countries";
import { AFRICA_TRADE_CACHE_TAGS } from "./cache-tags";

/**
 * Open buyer RFQs (BuyerDemand) for the international B2B track, reusing the
 * shared public-demand rules (admin-approved, not expired). Buyer contact
 * details never leave the server; suppliers respond through the existing
 * /demands flow, which enforces package and company checks.
 */

export interface AfricaOpenRfq {
  id: string;
  title: string;
  category: string | null;
  quantity: string;
  destination: string | null;
  /** Buyer company name when the RFQ was posted for a company workspace; null for an individual buyer. */
  buyerCompany: string | null;
  buyerCountry: string | null;
  responderCount: number;
  maxResponders: number;
  postedAt: string;
  expiresAt: string;
}

const cachedOpenRfqs = unstable_cache(
  async (limit: number): Promise<AfricaOpenRfq[]> => {
    const demands = await prisma.buyerDemand.findMany({
      where: { ...publicDemandWhere(), track: "international_b2b" },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        title: true,
        category: true,
        quantity: true,
        destination: true,
        maxResponders: true,
        createdAt: true,
        expiresAt: true,
        company: { select: { displayName: true, countryCode: true } },
        _count: { select: { contactRequests: true } },
      },
    });
    return demands.map((demand) => ({
      id: demand.id,
      title: demand.title,
      category: demand.category,
      quantity: demand.quantity,
      destination: demand.destination,
      buyerCompany: demand.company?.displayName ?? null,
      buyerCountry: demand.company?.countryCode ? countryName(demand.company.countryCode) : null,
      responderCount: demand._count.contactRequests,
      maxResponders: demand.maxResponders,
      postedAt: demand.createdAt.toISOString(),
      expiresAt: demand.expiresAt.toISOString(),
    }));
  },
  ["africa-trade-open-rfqs-v1"],
  { revalidate: 60, tags: [AFRICA_TRADE_CACHE_TAGS.listings] },
);

export async function listOpenAfricaRfqs(limit = 6) {
  return cachedOpenRfqs(Math.min(Math.max(limit, 1), 24));
}
