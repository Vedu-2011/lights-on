import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read public-data/*.json at runtime; make sure Vercel ships them.
  outputFileTracingIncludes: { "/**": ["./public-data/**/*.json"] },
  cacheComponents: true,
  partialPrefetching: true,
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
