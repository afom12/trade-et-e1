import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAfricaProductDetail, getRelatedAfricaProducts } from "@/lib/africa-product-detail-data";
import { AfricaProductDetailClient } from "@/features/marketplaces/components/africa-product-detail-client";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getAfricaProductDetail(id);

  if (!product) {
    return {
      title: "Product Not Found | TradeEthiopia",
    };
  }

  return {
    title: `${product.title} - African Marketplace | TradeEthiopia`,
    description: product.description || `Buy ${product.title} from verified suppliers on TradeEthiopia.`,
  };
}

export const revalidate = 60;

export default async function AfricaProductDetailPage({ params }: PageProps) {
  const { id } = await params;
  const product = await getAfricaProductDetail(id);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedAfricaProducts(product.category, id, 10);

  return <AfricaProductDetailClient product={product} relatedProducts={relatedProducts} />;
}
