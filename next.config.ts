import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained Node.js server in .next/standalone (server.js), started by start.mjs in the
  // container image (Dockerfile). Pages that show posts render on request from Cosmos DB.
  output: "standalone",
  poweredByHeader: false,
  images: {
    // Images are served as they are: no optimizer, and no sharp at runtime.
    unoptimized: true,
  },
  // Kept out of .next/standalone (and so out of the image): build-time tools (next.config.ts is
  // embedded in server.js; sharp only renders the OG images in prebuild), and sources and fixtures
  // the file tracer picks up from fs and path calls (server code is bundled).
  outputFileTracingExcludes: {
    "*": [
      "node_modules/typescript/**",
      "node_modules/sharp/**",
      "node_modules/@img/**",
      "node_modules/@emnapi/**",
      "node_modules/next/node_modules/sharp/**",
      "node_modules/next/node_modules/@img/**",
      "src/**",
      "test/**",
    ],
  },
};

export default nextConfig;
