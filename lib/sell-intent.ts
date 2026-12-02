import { SELLER_MARKET_STREAMS } from "@/lib/seller-market-streams";

/**
 * "Open the Sell journey here": a query flag on a public page. A signed-out
 * visitor who taps Sell signs in with this page as the callback, and the page
 * opens the journey once they are back, so they never lose their place.
 */
export const SELL_INTENT_PARAM = "sell";
/** Optional marketplace to preselect in the journey. */
export const SELL_MARKET_PARAM = "sell_market";

/** `path` (with any query) plus the Sell intent, keeping the other parameters. */
export function sellIntentHref(path: string, market?: string | null): string {
  const [pathname, query = ""] = path.split("#")[0].split("?");
  const search = new URLSearchParams(query);
  search.set(SELL_INTENT_PARAM, "1");
  if (market && isSellMarket(market)) search.set(SELL_MARKET_PARAM, market);
  else search.delete(SELL_MARKET_PARAM);
  return `${pathname || "/"}?${search.toString()}`;
}

/** The Sell intent in `search`, or null; `rest` is the query without it. */
export function readSellIntent(search: string): { market: string | null; rest: string } | null {
  const params = new URLSearchParams(search);
  if (params.get(SELL_INTENT_PARAM) !== "1") return null;
  const market = params.get(SELL_MARKET_PARAM);
  params.delete(SELL_INTENT_PARAM);
  params.delete(SELL_MARKET_PARAM);
  return { market: market && isSellMarket(market) ? market : null, rest: params.toString() };
}

function isSellMarket(value: string) {
  return SELLER_MARKET_STREAMS.some((market) => market.id === value);
}
