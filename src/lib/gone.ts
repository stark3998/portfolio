/**
 * Pages removed on purpose answer 410 Gone, not 404: search engines drop a 410 from their index
 * sooner. The Frontier Threat Defense pages and documents were taken down for good; each path
 * below has a route.ts that answers with `gone`. A post taken down in Blog Writer (its document a
 * tombstone, status unpublished) answers with `retiredPost` (src/proxy.ts).
 */
export const GONE_PATHS = [
  "/frontier-threat-defense",
  "/ai/frontier-threat-defense-kill-chain",
  "/ai/frontier-threat-defense-program-strategy",
  "/artifacts/frontier-threat-defense-kill-chain.html",
  "/artifacts/frontier-threat-defense-program-strategy.html",
] as const;

/** The response of a removed page: 410 Gone, for GET and HEAD. */
export function gone(request: Request): Response {
  return new Response(request.method === "HEAD" ? null : "Gone: this page was removed and will not come back.\n", {
    status: 410,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
      "x-robots-tag": "noindex",
    },
  });
}

/**
 * A small page of its own in the site's colours and type: a page Next.js renders answers 200 or
 * 404, never 410, so this one is answered before the router reaches the page (src/proxy.ts) and
 * cannot use the site's layout. Inline styles only (the CSP allows them); nothing to load.
 */
const RETIRED_POST_PAGE = `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Article retired · Jatin Madan</title>
<style>
:root { color-scheme: light; }
body {
  margin: 0;
  background: #fff;
  color: #13233b;
  font: 1.0625rem/1.6 ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", system-ui, Roboto,
    "Helvetica Neue", Arial, "Noto Sans", sans-serif;
  -webkit-font-smoothing: antialiased;
}
.wrap { max-width: 74rem; margin: 0 auto; padding: 0 clamp(1.25rem, 5vw, 3rem); }
header { border-bottom: 1px solid #e3e8e5; }
header a { display: inline-flex; align-items: center; min-height: 4rem; font-weight: 700; letter-spacing: -0.025em; color: inherit; text-decoration: none; }
main { max-width: 42rem; padding: clamp(3.5rem, 8vw, 5rem) 0 6rem; }
.meta { margin: 0; font-size: 0.875rem; color: #556270; }
h1 { margin: 0.75rem 0 0; font-size: clamp(2.25rem, 1.55rem + 2.9vw, 3.25rem); line-height: 1.04; letter-spacing: -0.036em; text-wrap: balance; }
.lede { margin: 1.5rem 0 0; font-size: clamp(1.1875rem, 1.04rem + 0.62vw, 1.375rem); line-height: 1.42; color: #556270; }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 2.25rem 0 0; }
.btn { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0.625rem 1.25rem; border: 1px solid #c3ccc7; border-radius: 999px; font-size: 0.9375rem; font-weight: 600; color: #13233b; text-decoration: none; }
.btn:hover { border-color: #13233b; }
.btn-primary { background: #13233b; border-color: #13233b; color: #fff; }
.btn-primary:hover { background: #0a5545; border-color: #0a5545; }
a:focus-visible { outline: 2px solid #0d6b58; outline-offset: 3px; }
</style>
</head>
<body>
<header><div class="wrap"><a href="/">Jatin Madan</a></div></header>
<div class="wrap">
<main>
<p class="meta">Error 410</p>
<h1>This article was retired</h1>
<p class="lede">It was taken down on purpose and will not come back at this address. Everything else I have written is still on the blog.</p>
<p class="actions"><a class="btn btn-primary" href="/blog">Read the writing</a><a class="btn" href="/">Home</a></p>
</main>
</div>
</body>
</html>
`;

/**
 * The response for a post taken down: 410 Gone with a small page that links /blog, noindex in the
 * header and in the page, for GET and HEAD. Never cached, like the article it stands in for: a post
 * published again renders at once.
 */
export function retiredPost(request: Request): Response {
  return new Response(request.method === "HEAD" ? null : RETIRED_POST_PAGE, {
    status: 410,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-cache, no-store, max-age=0, must-revalidate",
      "x-robots-tag": "noindex",
    },
  });
}
