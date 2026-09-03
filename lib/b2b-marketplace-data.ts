import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { buildPublicSupplierWhere } from "@/lib/supplier-directory";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { publicDemandWhere, toPublicDemand } from "@/lib/demand-access";

export const B2B_MARKETPLACE_CACHE_TAGS = {
  products: HOMEPAGE_CACHE_TAGS.products,
  suppliers: HOMEPAGE_CACHE_TAGS.suppliers,
  demands: "b2b-marketplace-demands",
} as const;

const getB2BMarketplaceProducts = unstable_cache(
  async () => {
    const products = await prisma.b2bProduct.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ isFeatured: "desc" }, { isLatest: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: 60,
      select: {
        id: true,
        companyId: true,
        productName: true,
        description: true,
        quality: true,
        categoryId: true,
        price: true,
        quantity: true,
        location: true,
        image: true,
        contact: true,
        email: true,
        isFeatured: true,
        isLatest: true,
      },
    });

    return products.map((product) => ({
      ...product,
      image: getAppwritePreviewUrl(product.image, 640),
      status: "Approved" as const,
    }));
  },
  ["b2b-marketplace-products-v1"],
  { revalidate: 60, tags: [B2B_MARKETPLACE_CACHE_TAGS.products] },
);

export const getB2BMarketplaceSuppliers = unstable_cache(
  async () => {
    const companies = await prisma.company.findMany({
      where: buildPublicSupplierWhere({ businessTrack: "international_b2b" }),
      select: {
        id: true,
        displayName: true,
        legalName: true,
        phone: true,
        city: true,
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
      profileVisible: true,
      displayName: company.displayName,
      legalName: company.legalName,
      phone: company.phone || "+251904944444",
      city: company.city,
      region: company.region,
      verified: company.status === "VERIFIED",
      productCount: company._count.b2bProducts,
    }));
  },
  ["b2b-marketplace-public-suppliers-v3"],
  { revalidate: 120, tags: [B2B_MARKETPLACE_CACHE_TAGS.suppliers] },
);

const getB2BMarketplaceDemands = unstable_cache(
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
  ["b2b-marketplace-demands-v1"],
  { revalidate: 60, tags: [B2B_MARKETPLACE_CACHE_TAGS.demands] },
);

export async function getB2BMarketplaceData() {
  const [productsResult, suppliersResult, demandsResult] = await Promise.allSettled([
    getB2BMarketplaceProducts(),
    getB2BMarketplaceSuppliers(),
    getB2BMarketplaceDemands(),
  ]);

  if (productsResult.status === "rejected") {
    console.error("B2B marketplace product data failed:", productsResult.reason);
  }
  if (suppliersResult.status === "rejected") {
    console.error("B2B marketplace supplier data failed:", suppliersResult.reason);
  }
  if (demandsResult.status === "rejected") {
    console.error("B2B marketplace demand data failed:", demandsResult.reason);
  }

  return {
    products: productsResult.status === "fulfilled" ? productsResult.value : [],
    suppliers: suppliersResult.status === "fulfilled" ? suppliersResult.value : [],
    demands: demandsResult.status === "fulfilled" ? demandsResult.value : [],
  };
}
