import { SavedProductsProvider } from "@/features/buyer-dashboard/components/saved-products-provider";

export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return <SavedProductsProvider>{children}</SavedProductsProvider>;
}
