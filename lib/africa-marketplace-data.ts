import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { buildPublicSupplierWhere } from "@/lib/supplier-directory";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { publicDemandWhere, toPublicDemand } from "@/lib/demand-access";

export const AFRICA_MARKETPLACE_CACHE_TAGS = {
  products: "africa-marketplace-products",
  suppliers: "africa-marketplace-suppliers",
  demands: "africa-marketplace-demands",
} as const;

const getAfricaMarketplaceProducts = unstable_cache(
  async () => {
    const products = await prisma.africaProduct.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 60,
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        price: true,
        moq: true,
        country: true,
        countryCode: true,
        flag: true,
        image: true,
        seller: true,
      },
    });

    return products.map((product) => ({
      ...product,
      image: getAppwritePreviewUrl(product.image, 640),
      status: "Approved" as const,
    }));
  },
  ["africa-marketplace-products-v1"],
  { revalidate: 60, tags: [AFRICA_MARKETPLACE_CACHE_TAGS.products] },
);

export const getAfricaMarketplaceSuppliers = unstable_cache(
  async () => {
    // For Africa marketplace, we want verified international B2B suppliers 
    // or those matching specific African criteria. We'll use the general pool of verified exporters.
    const companies = await prisma.company.findMany({
      where: buildPublicSupplierWhere({ businessTrack: "international_b2b" }),
      select: {
        id: true,
        region: true,
        status: true,
        _count: { select: { b2bProducts: { where: { status: "APPROVED" } } } },
      },
      orderBy: [{ isTrustBadge: "desc" }, { createdAt: "desc" }],
      take: 60,
    });

    return companies.map((company) => ({
      id: company.id,
      unlocked: false,
      profileVisible: false,
      displayName: null,
      legalName: null,
      city: null,
      region: company.region,
      verified: company.status === "VERIFIED",
      productCount: company._count.b2bProducts,
    }));
  },
  ["africa-marketplace-public-suppliers-v1"],
  { revalidate: 120, tags: [AFRICA_MARKETPLACE_CACHE_TAGS.suppliers] },
);

const getAfricaMarketplaceDemands = unstable_cache(
  async () => {
    const demands = await prisma.buyerDemand.findMany({
      where: {
        ...publicDemandWhere(),
        track: "international_b2b",
      },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        company: { select: { id: true, displayName: true, countryCode: true, city: true } },
        _count: { select: { contactRequests: true } },
      },
    });

    return demands.map((demand) => {
      const publicDemand = toPublicDemand(demand);
      return {
        ...publicDemand,
        createdAt: publicDemand.createdAt.toISOString(),
        expiresAt: publicDemand.expiresAt.toISOString(),
      };
    });
  },
  ["africa-marketplace-demands-v1"],
  { revalidate: 60, tags: [AFRICA_MARKETPLACE_CACHE_TAGS.demands] },
);

export async function getAfricaMarketplaceData() {
  const [productsResult, suppliersResult, demandsResult] = await Promise.allSettled([
    getAfricaMarketplaceProducts(),
    getAfricaMarketplaceSuppliers(),
    getAfricaMarketplaceDemands(),
  ]);

  if (productsResult.status === "rejected") {
    console.error("Africa marketplace product data failed:", productsResult.reason);
  }
  if (suppliersResult.status === "rejected") {
    console.error("Africa marketplace supplier data failed:", suppliersResult.reason);
  }
  if (demandsResult.status === "rejected") {
    console.error("Africa marketplace demand data failed:", demandsResult.reason);
  }

  return {
    products: productsResult.status === "fulfilled" ? productsResult.value : [],
    suppliers: suppliersResult.status === "fulfilled" ? suppliersResult.value : [],
    demands: demandsResult.status === "fulfilled" ? demandsResult.value : [],
  };
}
