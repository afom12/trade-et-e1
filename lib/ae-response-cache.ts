/**
 * Tiny in-memory TTL cache shared by the AliExpress-backed API routes
 * (`/api/ae/products`, `/api/ae/search`). AliExpress calls are the slowest
 * part of the Global Marketplace request path (signed request + external
 * round trip), so short-lived caching of identical queries meaningfully
 * speeds up repeat navigation within a warm server instance without risking
 * staleness for shoppers (product prices/stock don't change second to
 * second).
 */

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

const cache = new Map<string, CacheEntry>();
const MAX_ENTRIES = 200;

export function getCachedResponse<T>(key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.data as T;
}

export function setCachedResponse(key: string, data: unknown, ttlMs: number): void {
  cache.set(key, { expiresAt: Date.now() + ttlMs, data });
  if (cache.size > MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
}
