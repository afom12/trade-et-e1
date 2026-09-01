import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";

export const getAfricaProductDetail = unstable_cache(
  async (id: string) => {
    const product = await prisma.africaProduct.findUnique({
      where: { id },
    });

    if (!product) return null;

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
      image: getAppwritePreviewUrl(product.image, 1024),
      images: [
        getAppwritePreviewUrl(product.image, 1024),
        // Adding dummy images for gallery simulation since db only has one image column
        "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
      ],
      numericPrice: product.priceAmount ? Number(product.priceAmount) : 1200,
    };
  },
  ["africa-product-detail-v1"],
  { revalidate: 60, tags: ["africa-marketplace-products"] },
);
