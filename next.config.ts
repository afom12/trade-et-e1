import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Playwright uses a separate build directory so its test server can run
  // alongside a developer's active `next dev` process without sharing locks.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  /* config options here */
  // Pin the workspace root to this project. A stray lockfile in a parent
  // directory otherwise makes Turbopack infer the wrong root, which changes
  // module resolution and output file tracing.
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.aliexpress-media.com',
      },
      {
        protocol: 'https',
        hostname: 'ae-pic-a1.aliexpress-media.com',
      },
      {
        protocol: 'https',
        hostname: '*.alicdn.com',
      },
      {
        protocol: 'https',
        hostname: 'ae01.alicdn.com',
      },
      {
        protocol: 'https',
        hostname: 'cloud.appwrite.io',
      },
      {
        protocol: 'https',
        hostname: '*.jijistatic.com',
      },
      {
        protocol: 'https',
        hostname: 'pictures-ethiopia.jijistatic.com',
      },
      {
        protocol: 'https',
        hostname: '*.cloudfront.net',
      },
      {
        protocol: 'https',
        hostname: 'd13k5xkmdqbhs.cloudfront.net',
      },
    ],
  },
};

export default nextConfig;
