import { Metadata } from "next";
import { getAfricaProductCatalogData } from "@/lib/africa-product-catalog-data";
import { AfricaProductsCatalogClient } from "@/features/marketplaces/components/africa-products-catalog-client";

export const metadata: Metadata = {
  title: "African Marketplace Catalog | TradeEthiopia",
  description: "Browse verified African products.",
};

export default async function AfricaProductsPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const q = typeof searchParams.q === "string" ? searchParams.q : undefined;
  const category = typeof searchParams.category === "string" ? searchParams.category : undefined;
  const country = typeof searchParams.country === "string" ? searchParams.country : undefined;
  const page = typeof searchParams.page === "string" ? parseInt(searchParams.page) : 1;

  const data = await getAfricaProductCatalogData({
    q,
    category,
    country,
    page,
    limit: 24,
  });

  return (
    <AfricaProductsCatalogClient
      initialProducts={data.products}
      totalCount={data.totalCount}
      currentPage={data.currentPage}
      totalPages={data.totalPages}
    />
  );
}
