export interface SellerMarketStream {
  id: string;
  title: string;
  badge: string;
  badgeVariant: "emerald" | "indigo" | "sky" | "purple" | "slate";
  subtitle: string;
  clearingNote: string;
  iconType: "store" | "anchor" | "warehouse" | "globe" | "network";
  targetUrl: string;
}

export const SELLER_MARKET_STREAMS: SellerMarketStream[] = [
  {
    id: "local_market",
    title: "Local Market",
    badge: "Retail • ETB",
    badgeVariant: "emerald",
    subtitle: "Instant Telebirr & CBE",
    clearingNote: "Local ETB Commercial Clearing",
    iconType: "store",
    targetUrl: "/onboarding/local-ecommerce",
  },
  {
    id: "international_b2b",
    title: "International B2B",
    badge: "Export • USD",
    badgeVariant: "indigo",
    subtitle: "Bulk orders • LC Trade",
    clearingNote: "Customs & Port Djibouti Escrow Support",
    iconType: "anchor",
    targetUrl: "/onboarding/international-b2b",
  },
  {
    id: "local_b2b",
    title: "Local B2B",
    badge: "Wholesale • ETB",
    badgeVariant: "sky",
    subtitle: "Domestic volume & yard dispatch",
    clearingNote: "Domestic Tax Invoice & Yard Inspection",
    iconType: "warehouse",
    targetUrl: "/onboarding/local-b2b",
  },
  {
    id: "africa_regional",
    title: "Africa Regional",
    badge: "AfCFTA",
    badgeVariant: "purple",
    subtitle: "Preferential trade tariffs",
    clearingNote: "AfCFTA Rules of Origin Verification",
    iconType: "globe",
    targetUrl: "/onboarding/international-b2b?market=africa",
  },
  {
    id: "global_market",
    title: "Global Market",
    badge: "Worldwide",
    badgeVariant: "slate",
    subtitle: "Direct export & DHL shipping",
    clearingNote: "Direct Export & Air Cargo Clearing",
    iconType: "network",
    targetUrl: "/onboarding/international-b2b?market=global",
  },
];

/**
 * Seller dashboard for a seller who already has a company. Local marketplaces
 * open the Local B2B tab; everything else (or no context) opens International B2B.
 */
export function resolveSellerModeDashboard(marketId: string | undefined): string {
  const tab = marketId === "local_b2b" || marketId === "local_market" ? "local" : "international";
  return `/mydashboard/seller?tab=${tab}`;
}

/** Selects the marketplace implied by the page where the seller journey starts. */
export function resolveMarketStreamFromPathname(pathname: string): string | null {
  if (pathname.startsWith("/marketplace/local/wholesale")) return "local_b2b";
  if (pathname.startsWith("/marketplace/local")) return "local_market";
  if (pathname.startsWith("/marketplace/africa")) return "africa_regional";
  if (pathname.startsWith("/marketplace/b2b") || pathname.startsWith("/b2b")) return "international_b2b";
  if (pathname.startsWith("/global")) return "global_market";
  return null;
}

/**
 * Resolves the primary navigation URL and query parameters when one or multiple marketplace streams are chosen.
 */
export function resolveMarketStreamDestination(selectedIds: string[]): string {
  if (!selectedIds.length) {
    return "/onboarding/international-b2b";
  }

  // Find primary selected stream
  const primary = SELLER_MARKET_STREAMS.find((s) => s.id === selectedIds[0]) || SELLER_MARKET_STREAMS[0];
  const url = new URL(primary.targetUrl, "https://tradeethiopia.com");
  
  if (selectedIds.length > 1) {
    url.searchParams.set("streams", selectedIds.join(","));
  }

  // Return pathname + search
  return `${url.pathname}${url.search}`;
}

/**
 * Resolves clearing summary label for active stream selection.
 */
export function resolveClearingSummary(selectedIds: string[]): string {
  if (!selectedIds.length) {
    return "TradeEthiopia Commercial Clearing";
  }
  const stream = SELLER_MARKET_STREAMS.find((s) => s.id === selectedIds[0]);
  return stream ? stream.clearingNote : "Commercial Verification & Clearing";
}
