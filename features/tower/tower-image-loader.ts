"use client";

// Pre-generated WebP variants avoid cold, on-demand AVIF encoding for this gallery.
export default function towerImageLoader({ src, width }: { src: string; width: number }) {
  const size = width <= 480 ? 480 : width <= 800 ? 800 : 1280;
  return src.replace("/tower/", "/tower/optimized/").replace(/\.jpg$/, `-${size}.webp`);
}
