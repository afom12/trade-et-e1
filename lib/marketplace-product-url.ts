export type MarketplaceProductTrack = "africa" | "b2b" | "local" | "global";

const productBases: Record<MarketplaceProductTrack, string> = {
  africa: "/marketplace/africa/product",
  b2b: "/marketplace/b2b/product",
  local: "/marketplace/local/product",
  global: "/global/product",
};

export function getMarketplaceProductUrl(track: MarketplaceProductTrack, productId: string) {
  return `${productBases[track]}/${encodeURIComponent(productId)}`;
}
