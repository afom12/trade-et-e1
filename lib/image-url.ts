/**
 * Appwrite image URL optimizer.
 *
 * Rewrites Appwrite Storage `/view` URLs to `/preview` URLs with dynamic
 * width, height, quality, and format parameters. Appwrite generates
 * optimized thumbnails on the fly and caches them at the edge.
 *
 * This permanently optimizes **all existing images** in storage without
 * any re-upload or batch migration.
 *
 * Non-Appwrite URLs (Unsplash, AliExpress, Jiji, etc.) are returned
 * unchanged — Next.js Image handles optimization for those domains.
 */

export interface ImageUrlOptions {
  /** Target width in pixels. */
  width?: number;
  /** Target height in pixels. */
  height?: number;
  /** Quality 1–100. Default: 80 */
  quality?: number;
}

/**
 * Convert an Appwrite `/view` URL to an optimized `/preview` URL.
 *
 * Examples:
 * ```
 * getOptimizedImageUrl(
 *   "https://cloud.appwrite.io/v1/storage/buckets/B/files/F/view?project=P",
 *   { width: 400, quality: 80 }
 * )
 * // → "https://cloud.appwrite.io/v1/storage/buckets/B/files/F/preview?project=P&width=400&quality=80&output=webp"
 * ```
 */
export function getOptimizedImageUrl(
  url: string | null | undefined,
  opts?: ImageUrlOptions,
): string {
  if (!url) return "";

  // Only transform Appwrite Storage URLs
  if (!url.includes("appwrite.io/v1/storage/buckets/")) {
    return url;
  }

  // Replace /view with /preview
  let optimized = url.replace("/view?", "/preview?");

  // If URL didn't contain /view?, check for /view at end
  if (optimized === url) {
    optimized = url.replace(/\/view$/, "/preview");
  }

  // Append optimization parameters
  const separator = optimized.includes("?") ? "&" : "?";
  const params: string[] = [];

  if (opts?.width) params.push(`width=${opts.width}`);
  if (opts?.height) params.push(`height=${opts.height}`);
  params.push(`quality=${opts?.quality ?? 80}`);
  params.push("output=webp");

  return `${optimized}${separator}${params.join("&")}`;
}

/** Shorthand for catalog card thumbnails (400px wide). */
export function getCardThumbnail(url: string | null | undefined): string {
  return getOptimizedImageUrl(url, { width: 400, quality: 80 });
}

/** Shorthand for product detail hero images (800px wide). */
export function getDetailImage(url: string | null | undefined): string {
  return getOptimizedImageUrl(url, { width: 800, quality: 85 });
}
