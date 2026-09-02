import { Metadata } from "next";
import { Suspense } from "react";
import { getAfricaProductCatalogData } from "@/lib/africa-product-catalog-data";
import { AfricaProductsCatalogClient } from "@/features/marketplaces/components/africa-products-catalog-client";

export const metadata: Metadata = {
  title: "African Marketplace Catalog | TradeEthiopia",
  description: "Browse verified African products.",
};

export default async function AfricaProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const q = typeof resolvedSearchParams.q === "string" ? resolvedSearchParams.q : undefined;
  const category = typeof resolvedSearchParams.category === "string" ? resolvedSearchParams.category : undefined;
  const country = typeof resolvedSearchParams.country === "string" ? resolvedSearchParams.country : undefined;
  const page = typeof resolvedSearchParams.page === "string" ? parseInt(resolvedSearchParams.page) : 1;

  const data = await getAfricaProductCatalogData({
    q,
    category,
    country,
    page,
    limit: 24,
  });

  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" aria-busy="true" />}>
      <AfricaProductsCatalogClient
        initialProducts={data.products}
        totalCount={data.totalCount}
        currentPage={data.currentPage}
        totalPages={data.totalPages}
      />
    </Suspense>
  );
}
