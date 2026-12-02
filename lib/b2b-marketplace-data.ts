import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { b2bPostMarketplaceWhere } from "@/lib/africa-seller-products";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { buildPublicSupplierWhere } from "@/lib/supplier-directory";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { publicDemandWhere, toPublicDemand } from "@/lib/demand-access";
import { SELLER_NOT_LOCKED } from "@/lib/company-lock";

export const B2B_MARKETPLACE_CACHE_TAGS = {
  products: HOMEPAGE_CACHE_TAGS.products,
  suppliers: HOMEPAGE_CACHE_TAGS.suppliers,
  demands: "b2b-marketplace-demands",
} as const;

const getB2BMarketplaceProducts = unstable_cache(
  async () => {
    const products = await prisma.b2bProduct.findMany({
      // Posts made only for Africa or Global show on those marketplaces instead.
      where: { status: "APPROVED", ...b2bPostMarketplaceWhere("INTERNATIONAL_B2B"), AND: [SELLER_NOT_LOCKED] },
      // Newest first, so a seller's post shows at the top right after posting.
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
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
  ["b2b-marketplace-products-v2"],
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
        countryCode: true,
        status: true,
        logoUrl: true,
        tagline: true,
        isTrustBadge: true,
        _count: {
          select: {
            b2bProducts: { where: { status: "APPROVED" } },
            localProducts: { where: { status: "APPROVED" } },
          },
        },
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
      countryCode: company.countryCode,
      verified: company.status === "VERIFIED",
      // Same count as GET /api/suppliers, so the number does not change after sign-in.
      productCount: company._count.b2bProducts + company._count.localProducts,
      logoUrl: company.logoUrl,
      tagline: company.tagline,
      featured: company.isTrustBadge,
    }));
  },
  ["b2b-marketplace-public-suppliers-v4"],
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

const getB2BMarketplaceStats = unstable_cache(
  async () => {
    const [products, suppliers, openRequests] = await Promise.all([
      prisma.b2bProduct.count({
        where: { status: "APPROVED", ...b2bPostMarketplaceWhere("INTERNATIONAL_B2B"), AND: [SELLER_NOT_LOCKED] },
      }),
      prisma.company.count({ where: buildPublicSupplierWhere({ businessTrack: "international_b2b" }) }),
      prisma.buyerDemand.count({ where: { ...publicDemandWhere(), track: "international_b2b" } }),
    ]);
    return { products, suppliers, openRequests };
  },
  ["b2b-marketplace-stats-v1"],
  {
    revalidate: 120,
    tags: [
      B2B_MARKETPLACE_CACHE_TAGS.products,
      B2B_MARKETPLACE_CACHE_TAGS.suppliers,
      B2B_MARKETPLACE_CACHE_TAGS.demands,
    ],
  },
);

export async function getB2BMarketplaceData() {
  const [productsResult, suppliersResult, demandsResult, statsResult] = await Promise.allSettled([
    getB2BMarketplaceProducts(),
    getB2BMarketplaceSuppliers(),
    getB2BMarketplaceDemands(),
    getB2BMarketplaceStats(),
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
  if (statsResult.status === "rejected") {
    console.error("B2B marketplace stats failed:", statsResult.reason);
  }

  return {
    products: productsResult.status === "fulfilled" ? productsResult.value : [],
    suppliers: suppliersResult.status === "fulfilled" ? suppliersResult.value : [],
    demands: demandsResult.status === "fulfilled" ? demandsResult.value : [],
    stats: statsResult.status === "fulfilled" ? statsResult.value : null,
  };
}
