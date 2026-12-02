import B2BMarketplaceClient from "@/features/marketplaces/components/b2b-marketplace-client";
import { getB2BMarketplaceData } from "@/lib/b2b-marketplace-data";

export const revalidate = 60;

export default async function B2BMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; search?: string }>;
}) {
  const [resolvedParams, data] = await Promise.all([
    searchParams,
    getB2BMarketplaceData(),
  ]);

  return (
    <B2BMarketplaceClient
      searchParams={resolvedParams}
      initialProducts={data.products}
      initialSuppliers={data.suppliers}
      initialDemands={data.demands}
      initialStats={data.stats}
    />
  );
}
