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
  experimental: {
    serverActions: {
      // The app defines no Server Actions (uploads use API route handlers), so
      // the previous 100 MB limit only widened what an attacker could post.
      // 2 MB leaves headroom should a small action be added later.
      bodySizeLimit: "2mb",
    },
  },
  // Baseline security headers for every response. A Content-Security-Policy is
  // intentionally not set here yet: it needs an inventory of inline scripts and
  // third-party origins (payments, analytics, video) to avoid breaking pages.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // No includeSubDomains: subdomains are not verified to be HTTPS-only.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
  devIndicators: {
    position: "bottom-right",
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400, // 24-hour edge caching for all product images
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cloud.appwrite.io",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.aliexpress-media.com",
      },
      {
        protocol: "https",
        hostname: "ae-pic-a1.aliexpress-media.com",
      },
      {
        protocol: "https",
        hostname: "*.alicdn.com",
      },
      {
        protocol: "https",
        hostname: "ae01.alicdn.com",
      },
      // Kept: sellers and admins can enter image URLs on any HTTPS host, and
      // removing this would make those listings fail to render. Only https is
      // allowed, and Next 16 refuses to optimise images that resolve to
      // private/local IPs (images.dangerouslyAllowLocalIP defaults to false).
      // Tightening this to an allow-list needs an image-host inventory first.
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
