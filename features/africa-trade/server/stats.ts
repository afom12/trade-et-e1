import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { publicDemandWhere } from "@/lib/demand-access";
import { publicCatalogListingWhere, publicSellerListingWhere } from "../policy/listing-visibility";
import { AFRICA_TRADE_CACHE_TAGS } from "./cache-tags";
import { countAfricaSuppliers } from "./suppliers";

/**
 * Live Africa Trade figures for the overview page. Every number is a count
 * of publicly visible rows — nothing is estimated, rounded up or invented.
 */
export interface AfricaTradeStats {
  listings: number;
  verifiedSuppliers: number;
  /** Distinct supplier countries across live listings. */
  countries: number;
  openRfqs: number;
}

export const getAfricaTradeStats = unstable_cache(
  async (): Promise<AfricaTradeStats> => {
    const now = new Date();
    const [catalogCount, sellerCount, verifiedSuppliers, openRfqs, catalogCountries, sellerCountries] = await Promise.all([
      prisma.africaProduct.count({ where: publicCatalogListingWhere() }),
      prisma.b2bProduct.count({ where: publicSellerListingWhere({}, now) }),
      countAfricaSuppliers(),
      prisma.buyerDemand.count({ where: { ...publicDemandWhere(now), track: "international_b2b" } }),
      prisma.africaProduct.groupBy({ by: ["countryCode"], where: publicCatalogListingWhere() }),
      prisma.company.findMany({
        where: { b2bProducts: { some: publicSellerListingWhere({}, now) } },
        distinct: ["countryCode"],
        select: { countryCode: true },
      }),
    ]);
    const countries = new Set(
      [...catalogCountries.map((row) => row.countryCode), ...sellerCountries.map((row) => row.countryCode)]
        .filter(Boolean)
        .map((code) => code.toLowerCase()),
    );
    return {
      listings: catalogCount + sellerCount,
      verifiedSuppliers,
      countries: countries.size,
      openRfqs,
    };
  },
  ["africa-trade-stats-v1"],
  { revalidate: 120, tags: [AFRICA_TRADE_CACHE_TAGS.listings, AFRICA_TRADE_CACHE_TAGS.suppliers] },
);
