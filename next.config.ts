import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read public-data/*.json at runtime; make sure Vercel ships them.
  outputFileTracingIncludes: { "/**": ["./public-data/**/*.json"] },
  cacheComponents: true,
  // Old or hand-typed links like /search?q=houston: /find turns ?q= into the /search/<q> page (query is passed along).
  async redirects() {
    return [{ source: "/search", has: [{ type: "query", key: "q" }], destination: "/find", permanent: true }];
  },
  /** The share image is drawn per request (never saved, so no ISR writes); Vercel's CDN keeps a copy for 5 minutes. */
  async headers() {
    return [{ source: "/opengraph-image", headers: [{ key: "Vercel-CDN-Cache-Control", value: "max-age=300, stale-while-revalidate=600" }] }];
  },
  partialPrefetching: true,
  // Put the small page style files into the HTML so they do not block the first paint.
  experimental: { inlineCss: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
