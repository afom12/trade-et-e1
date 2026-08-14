import B2BProductsCatalogClient from "@/features/marketplaces/components/b2b-products-catalog-client";
import { getB2BProductCatalogPage } from "@/lib/b2b-product-catalog-data";

export const revalidate = 30;

export default async function B2BProductsListingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; search?: string; category?: string }>;
}) {
  const resolvedParams = await searchParams;
  const search = resolvedParams.q || resolvedParams.search || "";
  const category = resolvedParams.category || "All";
  const initialData = await getB2BProductCatalogPage({ search, category });

  return (
    <B2BProductsCatalogClient
      searchParams={resolvedParams}
      initialData={initialData}
    />
  );
}
