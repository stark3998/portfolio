/**
 * Pages removed on purpose answer 410 Gone, not 404: search engines drop a 410 from their index
 * sooner. The Frontier Threat Defense pages and documents were taken down for good; each path
 * below has a route.ts that answers with `gone`. A post taken down in Blog Writer (its document a
 * tombstone, status unpublished) answers with `retiredPost` (src/proxy.ts).
 *
 * Runs in Node directly too (test/gone.test.ts), so imports carry explicit extensions.
 */
import type { BlogPostMeta } from "./blog-types.ts";
import { formatPostDate } from "./post-display.ts";
import { PERSON_NAME } from "./profile.ts";
import { IGNITE_PATH, TOPICS, topicOfSlug } from "./topics.ts";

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

/** How many of the newest posts the page of a retired post lists. */
export const RETIRED_POST_LATEST = 3;

/** The site's sections, as its navigation lists them (src/components/Navbar.tsx). */
const SITE_SECTIONS = [
  { href: "/work", label: "Projects" },
  { href: "/blog", label: "Writing" },
  { href: IGNITE_PATH, label: "Ignite 2026" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export interface RetiredPostPage {
  /** The retired post's slug: its words can point to the topic hub closest to it. */
  slug?: string;
  /** The newest posts, newest first: the first RETIRED_POST_LATEST are listed. */
  latest?: readonly Pick<BlogPostMeta, "slug" | "title" | "publishedAt">[];
}

function escapeHtml(text: string): string {
  return text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");
}

/**
 * A ruled list of links, each with a line of HTML under it (`noteHtml`, escaped by the caller).
 * role="list": Safari drops the role of a list drawn without bullets.
 */
function linkList(items: readonly { href: string; label: string; noteHtml: string }[]): string {
  const rows = items.map(
    (item) => `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a><span class="note">${item.noteHtml}</span></li>`,
  );
  return `<ul class="list" role="list">\n${rows.join("\n")}\n</ul>`;
}

/**
 * The page of a post taken down, in the site's colours and type: a page Next.js renders answers 200
 * or 404, never 410, so this one is answered before the router reaches the page (src/proxy.ts) and
 * cannot use the site's layout. It says the article was retired, then offers what the 404 page
 * and the site's header and footer do: the site's sections, the closest topic hub when the slug's
 * words match one (topicOfSlug), the newest posts, the topic hubs and Ignite 2026. Inline styles
 * only (the CSP allows them); nothing to load. Everything from the blog is escaped.
 */
export function retiredPostPage({ slug, latest = [] }: RetiredPostPage = {}): string {
  const closest = slug ? topicOfSlug(slug) : undefined;
  const actions = closest
    ? `<a class="btn btn-primary" href="/topics/${closest.id}">More on ${escapeHtml(closest.noun)}</a><a class="btn" href="/blog">All writing</a>`
    : '<a class="btn btn-primary" href="/blog">Read the writing</a><a class="btn" href="/">Home</a>';
  const newest = latest.slice(0, RETIRED_POST_LATEST).map((post) => ({
    href: `/blog/${encodeURIComponent(post.slug)}`,
    label: post.title,
    noteHtml: `<time datetime="${escapeHtml(post.publishedAt)}">${escapeHtml(formatPostDate(post.publishedAt))}</time>`,
  }));
  const hubs = [
    ...TOPICS.map((hub) => ({ href: `/topics/${hub.id}`, label: hub.name, noteHtml: escapeHtml(hub.summary) })),
    { href: IGNITE_PATH, label: "Ignite 2026", noteHtml: "What shipped at Microsoft Ignite 2026" },
  ];
  const sections = SITE_SECTIONS.map((section) => `<li><a href="${section.href}">${section.label}</a></li>`).join("");

  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Article retired · ${PERSON_NAME}</title>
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
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; column-gap: 2rem; }
.brand { display: inline-flex; align-items: center; min-height: 4rem; font-weight: 700; letter-spacing: -0.025em; color: inherit; text-decoration: none; }
header ul { display: flex; flex-wrap: wrap; gap: 0 1rem; margin: -0.5rem 0 0.5rem; padding: 0; list-style: none; }
header li a { display: inline-flex; align-items: center; min-height: 2.75rem; font-size: 0.875rem; font-weight: 560; color: inherit; text-decoration: none; }
header li a:hover { text-decoration: underline; text-underline-offset: 0.3em; }
@media (min-width: 48rem) { header ul { gap: 0 1.25rem; margin: 0; } header li a { font-size: 0.9375rem; } }
main { max-width: 42rem; padding: clamp(3.5rem, 8vw, 5rem) 0 6rem; }
.meta { margin: 0; font-size: 0.875rem; color: #556270; }
h1 { margin: 0.75rem 0 0; font-size: clamp(2.25rem, 1.55rem + 2.9vw, 3.25rem); line-height: 1.04; letter-spacing: -0.036em; text-wrap: balance; }
.lede { margin: 1.5rem 0 0; font-size: clamp(1.1875rem, 1.04rem + 0.62vw, 1.375rem); line-height: 1.42; color: #556270; }
.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 2.25rem 0 0; }
.btn { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0.625rem 1.25rem; border: 1px solid #c3ccc7; border-radius: 999px; font-size: 0.9375rem; font-weight: 600; color: #13233b; text-decoration: none; }
.btn:hover { border-color: #13233b; }
.btn-primary { background: #13233b; border-color: #13233b; color: #fff; }
.btn-primary:hover { background: #0a5545; border-color: #0a5545; }
h2 { margin: 3.5rem 0 0; font-size: 1.25rem; line-height: 1.3; letter-spacing: -0.014em; }
.list { margin: 1rem 0 0; padding: 0; list-style: none; border-top: 1px solid #e3e8e5; }
.list li { display: grid; gap: 0.125rem; padding: 0.875rem 0; border-bottom: 1px solid #e3e8e5; }
.list a { justify-self: start; font-weight: 600; line-height: 1.4; color: #13233b; text-decoration: underline; text-decoration-color: rgb(13 107 88 / 0.55); text-decoration-thickness: 1px; text-underline-offset: 0.2em; }
.list a:hover { text-decoration-color: #0d6b58; text-decoration-thickness: 2px; }
.note { font-size: 0.9375rem; color: #556270; }
a:focus-visible { outline: 2px solid #0d6b58; outline-offset: 3px; }
</style>
</head>
<body>
<header><div class="wrap bar"><a class="brand" href="/">${PERSON_NAME}</a><nav aria-label="Primary"><ul>${sections}</ul></nav></div></header>
<div class="wrap">
<main>
<p class="meta">Error 410</p>
<h1>This article was retired</h1>
<p class="lede">It was taken down on purpose and will not come back at this address. Everything else I have written is still here.</p>
<p class="actions">${actions}</p>
${
  newest.length > 0
    ? `<section aria-labelledby="latest-title">\n<h2 id="latest-title">Latest writing</h2>\n${linkList(newest)}\n</section>\n`
    : ""
}<section aria-labelledby="topics-title">
<h2 id="topics-title">Topics</h2>
${linkList(hubs)}
</section>
</main>
</div>
</body>
</html>
`;
}

/**
 * The response for a post taken down: 410 Gone with retiredPostPage, noindex in the header and in
 * the page, for GET and HEAD. Never cached, like the article it stands in for: a post published
 * again renders at once.
 */
export function retiredPost(request: Request, page: RetiredPostPage = {}): Response {
  return new Response(request.method === "HEAD" ? null : retiredPostPage(page), {
    status: 410,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-cache, no-store, max-age=0, must-revalidate",
      "x-robots-tag": "noindex",
    },
  });
}
