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
