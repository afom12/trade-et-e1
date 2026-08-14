import B2BSuppliersClient from "@/features/marketplaces/components/b2b-suppliers-client";
import { getB2BMarketplaceSuppliers } from "@/lib/b2b-marketplace-data";

export const revalidate = 120;

export default async function B2BSuppliersPage() {
  const suppliers = await getB2BMarketplaceSuppliers();

  return (
    <B2BSuppliersClient
      initialSuppliers={suppliers.map((supplier) => ({
        ...supplier,
        phone: null,
        email: null,
      }))}
    />
  );
}
