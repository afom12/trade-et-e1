import { Metadata } from "next";
import { getAfricaMarketplaceData } from "@/lib/africa-marketplace-data";
import { AfricaMarketplaceClient } from "@/features/marketplaces/components/africa-marketplace-client";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

export const metadata: Metadata = {
  title: "Africa Marketplace | TradeEthiopia",
  description: "Connect with verified buyers and suppliers from all 54 African countries.",
};

export const revalidate = 60;

export default async function AfricaMarketplacePage() {
  const { products, suppliers, demands } = await getAfricaMarketplaceData();

  return (
    <>
      <AfricaMarketplaceClient
        products={products}
        suppliers={suppliers}
        demands={demands}
      />
      <MarketplaceFooter />
    </>
  );
}
