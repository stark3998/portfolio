import type { NextConfig } from "next";

/**
 * Content-Security-Policy for the site's pages. The gateway in front sets the other security
 * headers (HSTS, nosniff, Referrer-Policy, Permissions-Policy, framing, COOP); only the CSP is set
 * here, because it depends on what the pages load:
 *
 * - script-src 'unsafe-inline': Next.js streams the page data and bootstraps hydration with inline
 *   scripts (self.__next_f.push). A nonce would make every page dynamic, so it is not used.
 * - GA4 (googletagmanager.com, google-analytics.com) and Clarity (clarity.ms, c.bing.com): only
 *   loaded when NEXT_PUBLIC_GA_MEASUREMENT_ID / NEXT_PUBLIC_CLARITY_PROJECT_ID are set.
 * - style-src 'unsafe-inline': React style attributes.
 * - img-src: post media (/blog-media) and the certification badges (/badges) are same-origin.
 * - 'unsafe-eval' in development only (React Refresh).
 *
 * /blog-media (its own, stricter CSP), /_bw (internal) and /_next/static are left alone.
 */
const isDev = process.env.NODE_ENV === "development";

function csp(overrides: Partial<Record<string, string[]>> = {}): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'"] : []),
      "https://www.googletagmanager.com",
      "https://www.clarity.ms",
      "https://scripts.clarity.ms",
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      "https://*.google-analytics.com",
      "https://*.googletagmanager.com",
      "https://*.clarity.ms",
      "https://c.bing.com",
    ],
    "font-src": ["'self'"],
    "connect-src": [
      "'self'",
      "https://*.google-analytics.com",
      "https://*.analytics.google.com",
      "https://*.googletagmanager.com",
      "https://*.clarity.ms",
      "https://c.bing.com",
    ],
    "frame-src": ["'self'"],
    "frame-ancestors": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "manifest-src": ["'self'"],
  };
  for (const [name, extra] of Object.entries(overrides)) {
    directives[name] = [...(directives[name] ?? []), ...(extra ?? [])];
  }
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

const nextConfig: NextConfig = {
  // A self-contained Node.js server in .next/standalone (server.js), started by start.mjs in the
  // container image (Dockerfile). Pages that show posts render on request from Cosmos DB.
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // React <ViewTransition> for page transitions (src/components/PageTransition.tsx, Morph.tsx).
    viewTransition: true,
  },
  images: {
    // Images are served as they are: no optimizer, and no sharp at runtime.
    unoptimized: true,
  },
  async redirects() {
    // Feed addresses readers and tools guess: the feed of all writing lives at /blog/rss.xml.
    return [
      { source: "/feed.xml", destination: "/blog/rss.xml", permanent: true },
      { source: "/rss.xml", destination: "/blog/rss.xml", permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        // IndexNow key file: /<key>.txt answers only for the exact INDEXNOW_KEY, checked at request
        // time (src/app/indexnow/[key]/route.ts). Names shorter than 8 characters (robots.txt) never
        // match, and real files and routes are matched before this rewrite.
        source: "/:key([A-Za-z0-9-]{8,128}).txt",
        destination: "/indexnow/:key",
      },
    ];
  },
  async headers() {
    // When several entries match a path, the last one's CSP wins: specific paths come last.
    // The work screenshots and certification badges in public/ change only with a deploy: a week's
    // cache spares repeat visits a revalidation per file (Next.js serves public/ with max-age=0).
    const weekLong = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return [
      { source: "/work/:file([^/]+\\.webp)", headers: weekLong },
      { source: "/badges/:file([^/]+\\.webp)", headers: weekLong },
      {
        source: "/:path((?!blog-media/|_bw/|_next/static/).*)",
        headers: [{ key: "Content-Security-Policy", value: csp() }],
      },
      {
        // The standalone artifact documents load Google Fonts and are framed by /ai/<slug>. They are
        // indexed as part of the /ai/<slug> page that frames them, never as copies of their own.
        source: "/artifacts/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: csp({ "style-src": ["https://fonts.googleapis.com"], "font-src": ["https://fonts.gstatic.com"] }),
          },
          { key: "X-Robots-Tag", value: "noindex, indexifembedded" },
        ],
      },
    ];
  },
  // Kept out of .next/standalone (and so out of the image): build-time tools (next.config.ts is
  // embedded in server.js; sharp only renders the OG images in prebuild), and sources and fixtures
  // the file tracer picks up from fs and path calls (server code is bundled). Turbopack does not
  // apply this to the proxy's trace: scripts/prune-standalone.mjs (postbuild) removes those.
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
