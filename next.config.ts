import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read public-data/*.json at runtime; make sure Vercel ships them.
  outputFileTracingIncludes: { "/**": ["./public-data/**/*.json"] },
  cacheComponents: true,
  // Old or hand-typed links like /search?q=houston: /find turns ?q= into the /search/<q> page (query is passed along).
  async redirects() {
    return [{ source: "/search", has: [{ type: "query", key: "q" }], destination: "/find", permanent: true }];
  },
  /**
   * Pages made per request (never saved, so no ISR writes) still get a CDN copy on Vercel. Only Vercel reads this header.
   * "/" shows live alerts: 5 minutes. A home or county page has no live data in its HTML, and a new deploy clears the CDN.
   */
  async headers() {
    const cdn = (value: string) => [{ key: "Vercel-CDN-Cache-Control", value }];
    return [
      { source: "/", headers: cdn("max-age=300, stale-while-revalidate=600") },
      { source: "/home/:ccn", headers: cdn("max-age=86400, stale-while-revalidate=86400") },
      { source: "/county/:fips", headers: cdn("max-age=86400, stale-while-revalidate=86400") },
    ];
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
