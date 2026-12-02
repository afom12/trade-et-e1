import B2BProductDetailClient from "@/features/marketplaces/components/b2b-product-detail-client";
import { getB2BProductDetail, getRelatedB2BProducts } from "@/lib/b2b-product-detail-data";

export const revalidate = 60;

export default async function B2BProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const initialProduct = await getB2BProductDetail(id);
  const relatedProducts = initialProduct
    ? await getRelatedB2BProducts(initialProduct.category, id, 10)
    : [];

  return (
    <B2BProductDetailClient
      productId={id}
      initialProduct={initialProduct}
      relatedProducts={relatedProducts}
    />
  );
}
