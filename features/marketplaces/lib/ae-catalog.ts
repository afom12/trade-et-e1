/**
 * Shared types and helpers for talking to the AliExpress-backed Global
 * Marketplace catalog (`/api/ae/*`). Kept in one place so the landing page,
 * the product explore/search page, and the product detail page all agree on
 * the same shapes and the same client-side caching behavior.
 */

export interface AEProduct {
  product_id: number;
  product_title: string;
  product_main_image_url: string;
  target_sale_price: string;
  target_sale_price_currency: string;
  target_original_price: string;
  discount: string;
  evaluate_rate: string;
  lastest_volume: number;
  first_level_category_name: string;
  second_level_category_name: string;
  product_detail_url: string;
  shop_url: string;
}

export interface AEResponse {
  ae_source?: "aliexpress" | "mock" | "unavailable";
  aliexpress_ds_recommend_feed_get_response?: {
    result?: {
      products?: {
        traffic_product_d_t_o?: AEProduct[];
      };
      total_record_count?: number;
    };
  };
}

export interface AESearchProduct {
  itemId: string;
  title: string;
  itemMainPic: string;
  targetSalePrice: string;
  targetSalePriceCurrency: string;
  targetOriginalPrice: string;
  targetOriginalPriceCurrency: string;
  discount: string;
  evaluateRate: string;
  orders: string;
  cateId: string;
}

export interface AESearchResponse {
  ae_source?: "aliexpress" | "mock" | "unavailable";
  aliexpress_ds_text_search_response?: {
    code?: string;
    data?: {
      products?: {
        product?: AESearchProduct[];
        selection_search_product?: AESearchProduct[];
      };
      totalCount?: number;
    };
  };
}

/** Normalize a text-search response's product shape into the feed's product shape. */
export function mapSearchProducts(searchProducts: AESearchProduct[]): AEProduct[] {
  return searchProducts.map((p) => ({
    product_id: parseInt(p.itemId),
    product_title: p.title,
    product_main_image_url: p.itemMainPic,
    target_sale_price: p.targetSalePrice,
    target_sale_price_currency: p.targetSalePriceCurrency || "USD",
    target_original_price: p.targetOriginalPrice,
    discount: p.discount,
    evaluate_rate: p.evaluateRate,
    lastest_volume: parseInt(p.orders) || 0,
    first_level_category_name: "",
    second_level_category_name: "",
    product_detail_url: "",
    shop_url: "",
  }));
}

/** Sort products by discount percentage, highest first. Missing/unparsable discounts sort last. */
export function sortByDiscountDesc(products: AEProduct[]): AEProduct[] {
  const discountValue = (p: AEProduct) => {
    const parsed = parseFloat((p.discount || "").replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) ? parsed : -1;
  };
  return [...products].sort((a, b) => discountValue(b) - discountValue(a));
}

const CACHE_PREFIX = "ae_catalog_cache_v2_live_";
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes: fast repeat visits, still reasonably fresh

interface CacheEntry {
  savedAt: number;
  products: AEProduct[];
  totalCount: number;
}

/** Read a cached catalog response for the given key, if present and not expired. */
export function readCatalogCache(key: string, ttlMs: number = DEFAULT_TTL_MS): CacheEntry | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed: CacheEntry = JSON.parse(raw);
    if (!parsed?.products?.length) return null;
    if (Date.now() - parsed.savedAt > ttlMs) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Persist a catalog response for the given key for fast repeat visits. */
export function writeCatalogCache(key: string, products: AEProduct[], totalCount: number): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CacheEntry = { savedAt: Date.now(), products, totalCount };
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Storage full or unavailable — safe to ignore, it's purely a speed optimization.
  }
}
