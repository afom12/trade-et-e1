import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";

export const HOMEPAGE_CACHE_TAGS = {
  products: "homepage-products",
  suppliers: "homepage-suppliers",
  promotions: "homepage-promotions",
} as const;

const productSelect = {
  id: true,
  productName: true,
  quality: true,
  price: true,
  quantity: true,
  image: true,
  contact: true,
  email: true,
  isFeatured: true,
  isLatest: true,
  status: true,
  createdAt: true,
  company: { select: { displayName: true, legalName: true } },
  user: { select: { name: true, email: true } },
} as const;

function serializeProduct(product: Awaited<ReturnType<typeof queryLatestProducts>>[number]) {
  const postedBy =
    product.company?.displayName ||
    product.company?.legalName ||
    product.user?.name ||
    product.user?.email ||
    "Verified Supplier";

  return {
    id: product.id,
    productName: product.productName,
    quality: product.quality,
    price: product.price,
    quantity: product.quantity,
    image: getAppwritePreviewUrl(product.image, 640),
    contact: product.contact || "+251904944444",
    email: product.email,
    postedBy,
    sellerCompany: postedBy,
    isFeatured: product.isFeatured,
    isLatest: product.isLatest,
    status: "Approved",
    categoryTag: product.quality || "International B2B",
    marketplaceLabel: "International B2B",
    href: `/marketplace/b2b/product/${product.id}`,
    createdAt: product.createdAt,
  };
}

async function queryLatestProducts() {
  return prisma.b2bProduct.findMany({
    where: { status: "APPROVED", isLatest: true },
    orderBy: [{ isLatest: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: 12,
    select: productSelect,
  });
}

export const getHomepageProducts = unstable_cache(
  async () => {
    const [internationalProducts, localProducts, africaProducts, featured] = await Promise.all([
      queryLatestProducts(),
      prisma.localProduct.findMany({
        where: { status: "APPROVED", isLatest: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 12,
        select: {
          id: true, title: true, category: true, price: true, moq: true, unit: true,
          image: true, contact: true, sellerCompany: true, sellerName: true,
          isVerified: true, isLatest: true, track: true, createdAt: true,
        },
      }),
      prisma.africaProduct.findMany({
        where: { status: "APPROVED", isLatest: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 12,
        select: {
          id: true, title: true, category: true, price: true, moq: true,
          image: true, seller: true, country: true, isLatest: true, createdAt: true,
        },
      }),
      prisma.b2bProduct.findMany({
        where: { status: "APPROVED", isFeatured: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 10,
        select: productSelect,
      }),
    ]);

    const latest = [
      ...internationalProducts.map(serializeProduct),
      ...localProducts.map((product) => ({
        id: `local:${product.id}`,
        productName: product.title,
        quality: product.category,
        price: product.price,
        quantity: product.moq || product.unit || (product.track === "B2B_WHOLESALE" ? "Wholesale" : "Available"),
        image: getAppwritePreviewUrl(product.image, 640),
        contact: product.contact,
        email: null,
        postedBy: product.sellerCompany || product.sellerName || "Local Ethiopian Seller",
        sellerCompany: product.sellerCompany || product.sellerName || "Local Ethiopian Seller",
        isFeatured: false,
        isLatest: product.isLatest,
        status: "Approved",
        categoryTag: product.category,
        marketplaceLabel: product.track === "B2B_WHOLESALE" ? "Local B2B" : "Local Marketplace",
        href: `/marketplace/local/product/${product.id}`,
        createdAt: product.createdAt,
      })),
      ...africaProducts.map((product) => ({
        id: `africa:${product.id}`,
        productName: product.title,
        quality: product.category,
        price: product.price,
        quantity: product.moq || product.country,
        image: getAppwritePreviewUrl(product.image, 640),
        contact: null,
        email: null,
        postedBy: product.seller,
        sellerCompany: product.seller,
        isFeatured: false,
        isLatest: product.isLatest,
        status: "Approved",
        categoryTag: product.category,
        marketplaceLabel: "Africa Marketplace",
        href: `/marketplace/africa/product/${product.id}`,
        createdAt: product.createdAt,
      })),
    ]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 12)
      .map((product) => ({ ...product, createdAt: product.createdAt.toISOString() }));

    return {
      latest,
      featured: featured.map(serializeProduct),
    };
  },
  ["homepage-products-v2"],
  { revalidate: 60, tags: [HOMEPAGE_CACHE_TAGS.products] },
);

export const getHomepageSuppliers = unstable_cache(
  async () =>
    prisma.company.findMany({
      where: { status: "VERIFIED" },
      select: {
        id: true,
        displayName: true,
        legalName: true,
        businessTrack: true,
        city: true,
        region: true,
        countryCode: true,
        status: true,
        isTrustBadge: true,
      },
      orderBy: [{ isTrustBadge: "desc" }, { createdAt: "desc" }],
      take: 12,
    }),
  ["homepage-suppliers-v1"],
  { revalidate: 120, tags: [HOMEPAGE_CACHE_TAGS.suppliers] },
);

export const getHomepagePromotions = unstable_cache(
  async () => {
    const promotions = await prisma.promotionalShowcase.findMany({
      where: { isFeatured: true },
      orderBy: { displayOrder: "asc" },
    });

    return promotions.map((promotion) => ({
      ...promotion,
      image: getAppwritePreviewUrl(promotion.image, 1600, 80),
      createdAt: promotion.createdAt.toISOString(),
      updatedAt: promotion.updatedAt.toISOString(),
    }));
  },
  ["homepage-promotions-v1"],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.promotions] },
);

export async function getHomepageData() {
  const [productsResult, suppliersResult, promotionsResult] = await Promise.allSettled([
    getHomepageProducts(),
    getHomepageSuppliers(),
    getHomepagePromotions(),
  ]);

  if (productsResult.status === "rejected") {
    console.error("Homepage product data failed:", productsResult.reason);
  }
  if (suppliersResult.status === "rejected") {
    console.error("Homepage supplier data failed:", suppliersResult.reason);
  }
  if (promotionsResult.status === "rejected") {
    console.error("Homepage promotion data failed:", promotionsResult.reason);
  }

  return {
    products:
      productsResult.status === "fulfilled"
        ? productsResult.value
        : { latest: [], featured: [] },
    suppliers: suppliersResult.status === "fulfilled" ? suppliersResult.value : [],
    promotions: promotionsResult.status === "fulfilled" ? promotionsResult.value : [],
  };
}
