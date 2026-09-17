import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { buildProductGallery } from "@/lib/product-gallery";

export const getAfricaProductDetail = unstable_cache(
  async (id: string) => {
    const product = await prisma.africaProduct.findUnique({
      where: { id },
    });

    if (!product) return null;

    const images = buildProductGallery(product.image).map((image) =>
      getAppwritePreviewUrl(image, 1024),
    );

    return {
      id: product.id,
      title: product.title,
      description: product.description,
      category: product.category,
      price: product.price,
      moq: product.moq,
      country: product.country,
      countryCode: product.countryCode,
      flag: product.flag,
      seller: product.seller,
      image: images[0],
      images,
      numericPrice: product.priceAmount ? Number(product.priceAmount) : 1200,
    };
  },
  ["africa-product-detail-v1"],
  { revalidate: 60, tags: ["africa-marketplace-products"] },
);

export interface RelatedAfricaProduct {
  id: string;
  title: string;
  category: string;
  price: string;
  moq?: string | null;
  country: string;
  flag?: string | null;
  seller: string;
  image: string;
}

const queryRelatedAfricaProducts = unstable_cache(
  async (category: string, currentId: string, limit: number): Promise<RelatedAfricaProduct[]> => {
    const rows = await prisma.africaProduct.findMany({
      where: {
        status: "APPROVED",
        id: { not: currentId },
      },
      take: 20,
      orderBy: { createdAt: "desc" },
    });

    const mapped = rows.map((p) => {
      const gallery = buildProductGallery(p.image);
      const img = gallery[0]
        ? getAppwritePreviewUrl(gallery[0], 600, 80)
        : "/images/tractor-100hp.png";
      return {
        id: p.id,
        title: p.title,
        category: p.category,
        price: p.price,
        moq: p.moq,
        country: p.country,
        flag: p.flag,
        seller: p.seller,
        image: img,
      };
    });

    const categoryNorm = category.toLowerCase().trim();
    const inCategory = mapped.filter(
      (p) =>
        p.category.toLowerCase().includes(categoryNorm) ||
        categoryNorm.includes(p.category.toLowerCase()),
    );
    const others = mapped.filter((p) => !inCategory.some((item) => item.id === p.id));

    return [...inCategory, ...others].slice(0, limit);
  },
  ["africa-product-related-v1"],
  { revalidate: 60, tags: ["africa-marketplace-products"] },
);

export async function getRelatedAfricaProducts(category: string, currentId: string, limit = 10) {
  try {
    return await queryRelatedAfricaProducts(category, currentId, limit);
  } catch (error) {
    console.error("Related Africa products query failed:", error);
    return [];
  }
}

