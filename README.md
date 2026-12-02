# Jatin Madan — Portfolio

Personal portfolio and blog built with **Next.js 16**, **React 19**, **TypeScript** and **Tailwind CSS 4**. It runs as a **Next.js standalone server** in a container: the second container of the **Blog Writer** app on **Azure Container Apps**, which serves it on the site's hosts.

Production domain: **https://jatinmadan.com**

## Pages & Sections

### Design
Light only (`src/app/globals.css`): white paper, Prussian ink and one seal green, the system UI sans for everything (SF Pro on Apple devices, Segoe UI Variable on Windows; no web fonts), radius by hierarchy and shadows only on the work cards. The one ornament kept from the earlier "Credential" design is the guilloche microprint around the monogram. Every page is server-rendered; the facts live in `src/lib/profile.ts` (and `work.ts`, `topics.ts`, `community.ts`), shared with the JSON-LD.

**Motion** (`globals.css`, `src/components/PageTransition.tsx`, `Morph.tsx`, `MorphLink.tsx`): pages crossfade with React's `<ViewTransition>` (`experimental.viewTransition`): the old page is gone in 120 ms before the new one rises in, so no frame shows both. One element of a post card morphs into the article: its hero image when it shows one, else its title; a work card's screenshot morphs into its section on `/work` (a phone shot lifts out of the card and stands whole on wide screens; on phones `/work` crops it like the card). `MorphLink` tags the navigation with the item's transition type (`addTransitionType`), so only the clicked item morphs; it prefetches on intent (pointer, touch, focus) and marks its card `aria-busy` with a thin progress line while the page loads. Work screenshots rise into place with a CSS scroll-driven animation (`animation-timeline: view()`; their frames clip with `overflow: clip`, since a `hidden` box would capture the timeline), and work and post cards answer hover alike (three duration tokens, one curve). Without the View Transitions API or scroll timelines, pages simply change and content sits in place; `prefers-reduced-motion` turns every animation off. There is no page-wide smooth scrolling (a keyboard user opening a link mid-scroll would land the next page part-way down); only the article table of contents scrolls smoothly. Full page loads between pages of the site (links inside article HTML) use the browser's cross-document crossfade.

Every page ends with the footer: the pages of the site, the topic hubs and Ignite 2026, and the ways to follow along.

### Homepage (`/`)
- **Hero**: role, employer and place, the name (the page's only H1), the certification badges Jatin chose (`HERO_BADGES` in `src/lib/profile.ts`: the Azure expert certifications he earned and the Claude ones, each a link to Credly, shown as earned without dates) with the credentials in words beside them (the CISSP exam passed, the Microsoft certifications earned), one line on what Jatin does, two buttons (one filled: the writing; and **About me**) and the follow links as round icon buttons (LinkedIn, GitHub, X, RSS); beside them on wide screens a picture of the three apps (`HeroCollage.tsx`: static, decorative, nothing morphs, not loaded on small screens); then two ways in (`src/lib/entry-points.ts`): **Start here**, the current-standard (v2) article that cites the most sources (at least five; otherwise the Ignite 2026 hub), and **Now tracking**, the Ignite 2026 hub with its article count and the day it last changed (its newest post, or the tracker's `IGNITE_2026_UPDATED`)
- **What I work on**: the day job, right under the hero. One sentence on the current role (`CURRENT_ROLE` in `src/lib/profile.ts`), then its three parts (`WORK_AREAS`: identity modernization, AI security and governance, cloud security architecture), each two or three lines shortened from the role's highlights (`test/site-content.test.ts` checks every figure, acronym and name against the highlights a line cites) and ending in its topic hub with the article count; then **Before this**, the record before the current role, dated and newest first (`CAREER_BEFORE`), and a link to every role on `/about`
- **Projects**: the three apps of `src/lib/work.ts` as cards (screenshot, live address, name, tagline, three parts of the stack, links; the story is on `/work`). RoadTrip Copilot and the Entra Permissions Analyzer open on a narrow sign-in page, so their screenshots are phone captures (390×844 at 3x, public pages, signed out) in a phone drawn in CSS (`WorkShot.tsx`, `.device` in `globals.css`); the External ID lab keeps its desktop shot of its documentation homepage
- **Writing**: the newest posts but the Start here article (already in the hero), with a hero image only when it is not the post's title card, and the topic hubs with their article counts
- **Credentials** (the current certifications' badges and the papers in one line, each linked to `/about`) and a contact call to action (email; the follow links are in the footer just below)

### Projects (`/work`)
- Each app in full: screenshot, tagline, a story built from the same facts, stack, links and the writing on its topic
- **Open source**: the repositories on the allowlist (`OPEN_SOURCE` in `src/lib/work.ts`, in its order, each with a one-line description), as GitHub lists them at runtime (cached for 6 hours). A new public repository shows only once it is added to the allowlist; scrapers, personal trackers and anything from the day job stay off it

### About (`/about`)
- Bio, facts at a glance, focus areas, the full experience with highlights, certifications (with Credly links), publications, speaking, education, tools, **Learn from the community** and contact
- **Certifications** (`CERTIFICATIONS` in `src/lib/profile.ts`): each with the year earned and the day it expires, as its Credly badge records them. Whether one is current is worked out when the page renders (`isActive`), so the pages count current certifications, label the expired ones "Expired in <year>", and the JSON-LD `hasCredential` lists only the current ones. The badges are self-hosted 128 px WebP copies in `public/badges/` (`node scripts/build-badge-images.mjs` downloads them from Credly; run it by hand and commit the output)
- **Learn from the community** (`src/lib/community.ts`): the 50 verified community sources of the community research (newsletters and podcasts, tools, and blogs and write-ups on identity, AI agents, security operations, Purview, Intune and Ignite 2026), grouped, each with its author and a line on what it covers. Names, links and authors are exactly as the research recorded them, except that an MVP status it could not confirm is not claimed and an unidentified author is left out. The links are plain, followed links that open here; clicks report `outbound_click` with the destination's host

### Blog (`/blog`), topic hubs and Ignite 2026
- Posts published by **Blog Writer** into **Azure Cosmos DB** (`published-blogs`), read **at request time** with Entra ID and merged with repo-hosted content (see [Blog data](#blog-data))
- `/blog` lists **everything** (posts and interactive AI artifacts); its topic filters are links to the hubs
- **Topic hubs** `/topics/agents`, `/topics/identity`, `/topics/governance`: the posts whose pillar is the topic or whose tags put them in it (`src/lib/topics.ts`), the work built on the topic and **From the community**: two to five community sources offered on the topic (`communityFor`: the closest matches first, at most one newsletter or podcast). Other topics are 404s.
- **`/ignite-2026`**: the announcement tracker, every post whose title says "Ignite 2026" or whose tags contain "ignite" (case-insensitive; a tag or title naming another Ignite year does not count), grouped by topic, and the community recaps of the event
- **The Ignite 2026 tracker** (`src/lib/ignite2026.ts`): a typed list of announcements (product, feature, status GA or Preview, the day announced, Microsoft's own sources and, optionally, the slug of the post that covers it and `lastVerified`, the day its status was last checked, shown under the status as "Checked <date>"), rendered as a status table with an anchor per row (`/ignite-2026#<product-feature>`, or the row's own `anchor` to keep a link working after a rename). It is empty until rows are checked against their sources; until then the page shows the posts only. With every change to the rows (a re-check included), set `IGNITE_2026_UPDATED` to that day: it dates the hub (`igniteHubUpdated`, with its newest post) in the hub's header and its `dateModified`, on the home page and in the sitemap, and `npm test` checks the rows (https sources, real dates, unique anchors, post slugs)
- Article pages: a reading measure, **In short** (the post's excerpt as an answer-first summary under the title, with its count of sources and how many are on Microsoft Learn), a table of contents with a scroll spy (a disclosure on small screens), a CSS-only reading-progress line, the hero image (not title cards; preloaded), captions for images that carry a title (`src/lib/article-html.ts` turns them into `<figure>` and `<figcaption>`; it also drops images that are not the post's own `/blog-media/` files, which the CSP would block, and makes an empty table corner a data cell), responsive images (see [Images](#images-srcsets-crops-and-wide-diagrams)), tables and code blocks as focusable, named regions that scroll sideways (a table's region is named after the heading above it, "Table: Threat model", numbered when one name serves several tables, and that name is the table's visually hidden caption too; code blocks are "Code sample <n>": `src/lib/article-html.ts`, with `prepareScrollers` numbering both if that pass ever fails), checklists without checkboxes (Blog Writer's read-only checkboxes, which have no name, become boxes drawn in CSS and hidden from screen readers; a ticked item says "Checked" in visually hidden text), citation markers numbered like the References list, `[2]` where markdown-it writes `[2:1]` for a source's second citation, and named "Source 2" (ids and back-links unchanged), diagrams wider than the column in a region of their own that scrolls sideways too, with a **View full size** link to the SVG, **References** (the footnotes lifted out of the HTML by `src/lib/references.ts`: title, domain and a Microsoft Learn badge for learn.microsoft.com, plain followed links; titled **Sources cited**, `#sources`, when the article has its own References section), "Updated" when the post's content date (`updatedAt`, see [Blog data](#blog-data)) falls on a later day than `publishedAt`, corrections, series navigation, how the article was made (for an article written to the editorial standards, a v2 document that cites sources: researched and drafted by AI in Blog Writer, checked against the cited sources by automated checks, then reviewed and approved; for a post migrated from the earlier, automated pipeline, which cites nothing: that it predates the standards, with a link to the source it is based on, and a byline that says "AI-drafted summary of <source host>, published by Jatin Madan" with "Published by" in the author box) with links to the editorial standards and **Report an error** (an email with the article's title and address filled in), share links, an author box with credentials and follow links, and related posts (by tags and pillar)
- Renamed posts answer their old URL with a permanent redirect (308); a post taken down in Blog Writer (its document left as a tombstone, `status: "unpublished"`) answers **410 Gone** with a `noindex` page that says the article was retired and leads on: the site's sections, the topic hub its slug's words point to (if any), the three newest posts, the topic hubs and Ignite 2026
- **Feeds** (`src/lib/feed.ts`): `/blog/rss.xml` (the newest 30 posts and repo artifacts, `FEED_ITEMS`) and one per hub, `/topics/<pillar>/rss.xml` (the newest 30 posts the hub lists), announced on the hub with `<link rel="alternate">`. Gzipped for readers that take it, with a weak `ETag` and `Last-Modified`, and `304 Not Modified` for a reader that has the current version (`src/lib/http-cache.ts`: Next.js does not compress what route handlers return). Each post carries its whole sanitized article in `content:encoded` (hero image first, links and media absolute); the channel has an image (`public/feed-icon.png`), `dc:creator`, permalink guids, a `ttl` of 60 minutes and a `lastBuildDate` from its newest item. `/feed.xml` and `/rss.xml` redirect (308) to `/blog/rss.xml`

### Editorial standards (`/editorial`)
- How articles are made, in plain language: researched and written by Blog Writer, the owner's AI pipeline (sources, outline, draft, critique and revision by AI models; automated checks that re-fetch every cited source and test each claim), then reviewed, edited and approved by the owner; every factual claim taken from a source cited, while his own experience and recommendations are written in the first person; corrections dated on the article; community work credited; the illustrations made with an AI image model; and the older posts from the earlier, automated pipeline, which predate these standards. Linked from the footer, the author box and every article. Prerendered; `EDITORIAL_UPDATED` (`src/lib/editorial.ts`) dates it

### AI (`/ai`)
- AI section surfacing **AI-tagged posts and interactive HTML artifacts**
- Artifacts are self-contained HTML documents rendered in a full-screen sandboxed `<iframe>` viewer at `/ai/<slug>`
- Artifacts are **repo-hosted** (`public/artifacts/*.html` registered in `content/artifacts.ts`) and prerendered at build time; posts from Cosmos DB always render at `/blog/<slug>`. The standalone files under `/artifacts/` answer with `X-Robots-Tag: noindex, indexifembedded`: they are indexed as part of the `/ai/<slug>` page that frames them, not as duplicates of it

### Contact (`/contact`)
- Social links (LinkedIn, GitHub, X/Twitter) and email contact card

## Tech Stack

| Category | Technologies |
|---|---|
| Framework | Next.js 16 (App Router, standalone server) |
| Language | TypeScript, React 19 |
| Styling | Tailwind CSS 4, a light-only design system (CSS variables, system UI fonts) |
| Motion | React `<ViewTransition>` (View Transitions API), CSS scroll-driven animations |
| Blog Backend | Azure Cosmos DB + Blob Storage (Entra ID, read at request time) |
| Analytics | Google Analytics 4, Microsoft Clarity (both optional, loaded when idle) |
| Hosting | Azure Container Apps (second container of the Blog Writer app) |
| Deployment | GitHub Actions → `az acr build` → `az containerapp update` |

## Architecture

```
                     Azure Container App (one replica, Blog Writer's)
 visitors ──https──▶ ingress ──▶ app container: Blog Writer (FastAPI, :8000)
                                   │  Host jatinmadan.com / www: GET and HEAD only,
                                   │  cookies, Authorization, x-ms-*, x-middleware-*
                                   │  and x-bw-* removed; /_bw/* never forwarded
                                   ▼
                                 portfolio container: this repository
                                   Next.js standalone server on 127.0.0.1:3000
                                   │  managed identity (AZURE_CLIENT_ID), Entra ID only
                                   ├──▶ Cosmos DB  published-blogs  (Built-in Data Reader)
                                   └──▶ Blob       published        (Storage Blob Data Reader)
```

- **Only the replica reaches the site.** The server binds `127.0.0.1` (`PORTFOLIO_BIND`), so nothing else in the Container Apps environment can connect to it. Blog Writer's gateway is the only ingress target; it proxies the site hosts to `http://127.0.0.1:3000` and sets `x-forwarded-host` / `x-forwarded-proto`.
- **Publishing needs no build.** Blog Writer upserts the post's document in Cosmos DB, calls `POST http://127.0.0.1:3000/_bw/revalidate`, then polls `GET http://127.0.0.1:3000/blog/<slug>` until the page carries `<meta name="bw-updated-at" content="<the document's updatedAt>">`. No GitHub Actions build, workflow dispatch or PAT.
- **Rendering.** Pages that show posts or GitHub data render on each request from in-process caches: `/`, `/work`, `/blog`, `/blog/<slug>`, `/topics/<pillar>`, `/ignite-2026`, `/ai`, `/sitemap.xml`, `/blog/rss.xml`, `/topics/<pillar>/rss.xml`. `/about`, `/editorial`, `/contact`, `/ai/<slug>` (repo artifacts), `robots.txt` and the web manifest are prerendered at build time. `next build` never reads Cosmos DB: it needs no Azure credentials or network access to Azure.
- **Responses.** Dynamic pages are `Cache-Control: private, no-store` (the Next.js default); real 404s for unknown and future posts; `X-Powered-By` is off. Pages taken down for good (Frontier Threat Defense: `/frontier-threat-defense`, its two `/ai/` documents and their `/artifacts/` files) answer **410 Gone** with `X-Robots-Tag: noindex` (`src/lib/gone.ts`), so search engines drop them sooner than a 404. So does `/blog/<slug>` for a post taken down (a tombstone in `published-blogs`), with a page of its own that leads on to the rest of the site (the newest posts come from the blog cache), `noindex` and `no-store` (a post published again renders at once): a page Next.js renders answers 200 or 404 only, so `src/proxy.ts` answers it before the router reaches the page, from the same in-process blog cache. The proxy bundles its own copy of the blog loader, as pages and route handlers do, and Turbopack does not apply `outputFileTracingExcludes` to its trace, so `postbuild` (`scripts/prune-standalone.mjs`) takes the sources and fixtures it pulls in back out of `.next/standalone`.

### Internal routes (`/_bw/*`)

Reachable only inside the replica: the server listens on `127.0.0.1`, and the gateway never forwards `/_bw/*` from the public hosts, forwards nothing but GET and HEAD, and strips `x-bw-*` headers. They live in `src/app/%5Fbw/` because Next.js treats folders that start with `_` as private.

| Route | Behavior |
|---|---|
| `GET /_bw/health` | `200 ok`. Never touches Cosmos DB or Blob storage. |
| `POST /_bw/revalidate` | Requires `x-bw-internal: 1` (anything else: 404). Body `{"slugs"?: ["<slug>", ...]}` (each slug must match the contract's slug pattern; at most 100; body at most 16 KB; otherwise 400). Drops the blog cache, revalidates `/`, `/blog`, `/ai`, `/blog/<slug>` for each slug, `/sitemap.xml` and `/blog/rss.xml`, starts the reload, and answers `{"revalidated": [...]}`. |

## Blog data

`src/lib/blog.ts` keeps one cache per server process in front of the loader (`src/lib/blog-sync.ts`):

- **Fresh for 60 seconds**; the next request then reloads. A reload first lists every renderable document's id and `_etag` (with `publishedAt`, `contentModifiedAt`, `corrections` and `canonicalUrl`, for the sitemap: small rows) and reads and processes only the newest `BLOG_MAX_POSTS` (default 50) whose version changed.
- **A list cap, not a site cap**: the lists, hubs and feeds hold the newest `BLOG_MAX_POSTS` posts; every older published post (the archive) still renders at `/blog/<slug>` with its media, is in the sitemap and can be a redirect target. It is read, validated and sanitized when its page or media is first asked for, and the last 32 such posts stay processed in memory (`src/lib/blog.ts`), so the 0.5 GiB container never holds the whole blog.
- **One load at a time**: concurrent requests share it.
- **Last good data**: a failed load (Cosmos DB unreachable, credentials, timeouts of 10 s per request and 20 s per query) is logged without secrets, the last good data keeps being served, and the load is retried after 15 seconds. With no good data yet (a fresh process), blog pages fail with HTTP 500 instead of showing an empty blog.
- **`POST /_bw/revalidate`** makes the next request reload whatever the age of the data.
- **Never during `next build`**: reading the blog while prerendering throws, so a page cannot bake posts into the image by accident.

What renders is decided as before:

1. **Renderable documents**: published v2 documents and legacy v1 documents (no `schemaVersion`) whose `publishedAt` has passed, newest first; the lists hold the newest `BLOG_MAX_POSTS` (0 = all) and the rest render on demand. Future-dated and unpublished documents never render; every load also lists the ids of the tombstones (`status: "unpublished"`, `SELECT VALUE c.id`), whose addresses answer 410 Gone. `status: "redirect"` stubs make `/blog/<old-slug>` a permanent redirect (HTTP 308) to the new slug, provided the target is a rendered post (otherwise a 404).
2. **Validation**: every v2 document against the pinned contract (`src/lib/published-blogs.v2.schema.json`, Ajv 2020-12, strict) and the reader-side invariants (id equals slug, media listed in `assets`, each `variantOf` naming another listed asset, `toc` equal to the headings). A document that violates the contract is never rendered and is logged; if an earlier version of it rendered, that version stays until the document is fixed. What only needs fixing in Blog Writer (a hero crop under Google's 50,000 pixels, or a 16x9 crop narrower than the 1200 px Discover asks for) renders, with a warning in the log.
3. **Sanitization**: every `htmlContent` (v2 and legacy) with a `rehype-sanitize` schema generated from the pinned sanitizer profile (`src/lib/sanitizer-profile.json`, `clobberPrefix: ''`).
4. **Post-count floor**: a load that returns fewer than `max(1, 50%)` of the posts of the last good load fails, so a wrong account, an emptied container or a broken query never wipes the blog (the site keeps the last good data). `ALLOW_POST_DROP=1` accepts the drop; a restarted process has no previous load and only needs one post.
5. **The publish marker**: each article page renders `<meta name="bw-updated-at" content="...">` with the document's `updatedAt` exactly as stored.
6. **Content dates**: the contract's `updatedAt` is the last write of any kind (a re-render, a redirect, a pillar fix), so it is kept only for the marker. What readers and search engines see ("Updated", `dateModified`, `article:modified_time`, the sitemap's `lastmod`, the feeds' `lastBuildDate`) is the content date (`contentModified` in `src/lib/blog-normalize.ts`): the document's `contentModifiedAt`, which Blog Writer moves only for a substantive change (added credits or links and typo fixes leave it, even with a dated note); for a document without it, the newest of `publishedAt` and the dated corrections; for a legacy document, `publishedAt`.

The contract copies and `test/fixtures/xss` are pinned to Blog Writer commits (see the `$comment` in each JSON file): `src/lib/published-blogs.v2.schema.json` to `94de1f2eb49028fea3c6f79a6badd54e1a9c2a95`, the sanitizer profile and the XSS fixtures to `aae7232626fa7ff6a914ad954f902985cf3ae435`. Update them by copying the files again, never by editing them here.

### Post media (`/blog-media/<slug>/<file>`)

Post HTML, hero images and Open Graph images reference media on this origin as `/blog-media/<slug>/<file>` (`og:image` as `https://jatinmadan.com/blog-media/...`). The route handler looks the exact path up in the `assets[]` of the rendered posts and streams the blob that entry names (`<slug>/<file>` in the private `published` container). URL segments are never turned into blob names; anything not listed is a 404.

- Content type from a fixed list: png, jpg/jpeg, webp, gif, avif, svg. An SVG is gzipped for a client that takes gzip (its own ETag, `"<sha256>-gz"`, and `Vary: Accept-Encoding`); the gzipped bytes stay in memory by SHA-256 (`GzipCache`, least recently used out past 16 MB), so a repeat request neither reads the blob nor compresses it again. Raster images are sent as they are.
- Every response: `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox`, so an SVG opened directly (a diagram's **View full size**) runs nothing and loads nothing but the fonts embedded in it.
- Successful responses: `Cache-Control: public, max-age=31536000, immutable` (file names are content-hashed) and the document's SHA-256 as `ETag` (`If-None-Match` gets a 304).
- Integrity: an SVG is read whole and must match the document's SHA-256 and carry nothing active (scripts, event handlers, external references) before it is sent; a raster image is streamed with its last chunk held back until the hash matches, so a mismatch ends the response incomplete and no cache keeps it.

### Images: srcsets, crops and wide diagrams

Blog Writer lists several files per illustration in `assets[]`: the full-size master that `heroImage.url` and the body's `<img src>` name, its width variants (`variantOf` the master, with `width` and `height`) and three centre crops of the hero (`crop` `16x9`, `4x3` or `1x1`, `variantOf` the hero). For the hero that is a 1536x1024 master with variants 640, 960 and 1200 px wide and crops of 1536x864, 1365x1024 and 1024x1024 (Blog Writer never upscales, so the 1x1 is 1024 px); for a body image, a 1024x1024 master with variants 480 and 768 px wide. Each is an asset like any other, served by `/blog-media` (the fixture post `evidence-before-an-agent-goes-live` lists them as Blog Writer writes them). `src/lib/blog-normalize.ts` (`imageSets`) turns them into the post's `imageVariants` (each master's renditions, narrowest first, the master last) and `heroCrops`.

- **srcset**: the image optimizer is off (`next.config.ts`), so `sizes` alone chose nothing and every device loaded the 1536 px master. The hero (on its article and on cards: `src/components/PostImage.tsx`, a plain `<img>`) and each body image whose src is a master with variants (`src/lib/article-html.ts`) get a `srcset` and the `sizes` of where they show: `(min-width: 1200px) 68rem, 100vw` for the article hero (preloaded with the same `imageSrcSet` and `imageSizes`), `(min-width: 1024px) 40rem, calc(100vw - 2.5rem)` on a card, `(min-width: 768px) 42rem, calc(100vw - 2.5rem)` in the article column. `src` stays the master. A master's own width is its asset entry's, else the hero image's or its `<img>`'s; without one its variants are not used (a warning).
- **Hero crops** lead `BlogPosting.image` (see [SEO](#seo)). Every crop is listed; one under the 50,000 pixels (width times height) Google asks of article images, or a 16x9 crop narrower than the 1200 px Discover asks for, comes with a warning. Blog Writer's sizes raise none: the 1200 px are Discover's, for its 16:9 previews, not a floor for every crop.
- **Wide diagrams**: a diagram (`<figure class="mermaid">`) wider than its room in the column (638 px: 42rem less the figure's padding and border) goes in a focusable region named "Diagram <n>" that scrolls sideways, like a table, and is never drawn below 70% of its size, so its 16 px labels stay above 11 px (one that would overflow a wide screen's figure by less than 15% fits it there instead of hiding a few pixels behind a scroll). A **View full size** link to the SVG follows it.

## Environment Variables

The container needs no secrets. Blog Writer's Terraform (`infra/v2`) sets these on the `portfolio` container:

| Variable | Required | Description |
|---|---|---|
| `AZURE_CLIENT_ID` | Yes (Azure) | Client ID of the user-assigned managed identity the site reads with (`DefaultAzureCredential` picks it) |
| `COSMOS_ENDPOINT` | Yes | Cosmos DB account endpoint of Blog Writer v2, `https://<account>.documents.azure.com:443/` |
| `COSMOS_DATABASE` | Yes | Cosmos DB database (`blog-writer`) |
| `COSMOS_CONTAINER` | No | Container to read; default `published-blogs` |
| `BLOB_ENDPOINT` | Yes | Blob endpoint of the Blog Writer storage account, `https://<account>.blob.core.windows.net/` |
| `BLOB_CONTAINER` | No | Private container holding post media; default `published` |
| `PORTFOLIO_BIND` | No | Address to listen on; default `127.0.0.1` (the image's default too) |
| `PORT` | No | Port; default `3000` |

Optional:

| Variable | Description |
|---|---|
| `BLOG_SOURCE` | `cosmos` (default) or `fixtures`: serve `test/fixtures/blog` instead (offline development and tests; never deploy it) |
| `BLOG_FIXTURES_DIR` | Fixture directory for `BLOG_SOURCE=fixtures`; default `test/fixtures/blog` relative to the working directory |
| `BLOG_MAX_POSTS` | How many posts the lists, hubs and feeds hold, newest first; default 50, 0 = all. Older published posts still render on demand and are in the sitemap |
| `ALLOW_POST_DROP` | `1` accepts a load that loses more than half of the posts (see the post-count floor) |
| `GITHUB_TOKEN` | Raises the GitHub API limit for the repository list on `/work` (unauthenticated: 60 requests an hour per IP; a fetch is one request, a refresh a conditional one) |
| `INDEXNOW_KEY` | The [IndexNow](https://www.indexnow.org/documentation) key: when set, the site serves it at `/<key>.txt` (see [IndexNow](#indexnow)) |
| `AZURE_TOKEN_CREDENTIALS` | Narrows `DefaultAzureCredential`, e.g. `AzureCliCredential` locally |
| `PORTFOLIO_WARMUP` | `0` turns off the warm-up requests `start.mjs` makes once the server answers |
| `NODE_OPTIONS` | The image sets `--max-old-space-size=256` (the container has 0.5 GiB) |

Build time (inlined into the pages by `next build`; setting them on the running container changes nothing):

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for metadata, sitemap and feed; the Docker build argument defaults to `https://jatinmadan.com` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 Measurement ID |
| `NEXT_PUBLIC_CLARITY_PROJECT_ID` | Microsoft Clarity project ID |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Search console verification tags (optional when the domains are verified by DNS) |

The image build takes all five as build arguments (`Dockerfile`; empty ones are left out of the pages). The deploy workflow sets the four IDs from the repository variables `GA_MEASUREMENT_ID`, `CLARITY_PROJECT_ID`, `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` (or the `deploy` environment's variables of those names): set them, then run the Deploy workflow or push to `master`. `scripts/deploy-aca.sh` takes them from its environment, as `NEXT_PUBLIC_<name>` or under the same four names, trims them, refuses a value that is not the ID alone (a pasted `<meta>` tag, a URL) and notes the ones not set. Every build replaces the site, so a laptop deploy without them takes them off it. `.dockerignore` keeps `.env*` out of the build context, so a local `.env` never reaches the image.

## IndexNow

Search engines that support [IndexNow](https://www.indexnow.org/documentation) check that whoever pings them for a host holds the host's key, by fetching `https://<host>/<key>.txt`. Set `INDEXNOW_KEY` on the `portfolio` container to a key of 8 to 128 letters, digits and dashes (for example a random 32-character hex string). The site then answers `GET /<key>.txt` with the key as `text/plain` (`next.config.ts` rewrites `/<name>.txt` to `src/app/indexnow/[key]/route.ts`, which reads the variable at request time). Any other name, and every name while the variable is unset or not a valid key, is a 404; `robots.txt` is unaffected. Every answer carries `X-Robots-Tag: noindex`. Two aliases answer like the key file: `/indexnow/<key>` (the rewrite's target can be requested directly) and `/<key>.TXT` (Next.js matches rewrites case-insensitively).

The site never pings IndexNow itself: Blog Writer submits the URLs it publishes, with the same key. Give both containers the same value.

## Local Development

```bash
npm install
BLOG_SOURCE=fixtures npm run dev        # offline: the committed fixtures in test/fixtures/blog
```

Open `http://localhost:3000`. Against the real blog, sign in with your own account (it needs Cosmos DB Built-in Data Reader on `published-blogs` and Storage Blob Data Reader on `published`; Blog Writer's owner has both):

```bash
az login
export COSMOS_ENDPOINT=https://<account>.documents.azure.com:443/ COSMOS_DATABASE=blog-writer
export BLOB_ENDPOINT=https://<account>.blob.core.windows.net/
export AZURE_TOKEN_CREDENTIALS=AzureCliCredential
npm run dev
```

The endpoints are Blog Writer's Terraform outputs (`terraform -chdir=infra/v2 output -raw cosmos_endpoint`, `... storage_blob_endpoint` in the Blog Writer repository).

The production server, as the container runs it:

```bash
npm run build
PORTFOLIO_BIND=127.0.0.1 PORT=3100 BLOG_SOURCE=fixtures node start.mjs   # or the variables above
```

`start.mjs` copies `.next/static` and `public/` next to `.next/standalone/server.js` the first time (the Dockerfile does that in the image), sets `HOSTNAME` from `PORTFOLIO_BIND`, and requests `/blog` and `/` once to warm the caches.

```bash
npm run lint
npm test              # node:test: sanitizer XSS corpus, document processing (image variants and hero crops included),
                      # loader and cache, media and its gzip cache, revalidate, GitHub, references, srcsets and wide
                      # diagrams, checklists, citation markers and named tables, the retired-post page, topic hubs
                      # and Ignite matching, IndexNow, work and community data, feeds, JSON-LD,
                      # and the résumé PDF against the facts
npm run test:smoke    # after npm run build: starts the standalone server on the fixtures and checks the pages
                      # (one H1 each), the résumé, hubs, references, checklists, citation markers and named tables,
                      # srcsets, a wide diagram and the hero crops, the publish marker, media, 404s and the 410 of a
                      # post taken down, IndexNow and /_bw
```

## Build & Deploy

```bash
npm run build    # prebuild renders the OG images, then next build (no Azure access), then postbuild prunes the standalone output
docker build -t portfolio .    # or az acr build, below
```

The image (`Dockerfile`): `node:24-bookworm-slim` pinned by digest, `npm ci` and `npm run build`, then a runtime stage with `.next/standalone`, `.next/static`, `public/` and `start.mjs`, `tini` as PID 1, the non-root `node` user over read-only files, `NODE_ENV=production`, `NEXT_TELEMETRY_DISABLED=1`.

### GitHub Actions

- **`.github/workflows/ci.yml`** (pull requests and pushes to `master`): `npm ci`, lint, unit tests, `npm run build` with `BLOG_SOURCE=fixtures` and no Azure access, and the standalone smoke test.
- **`.github/workflows/deploy.yml`** (after CI succeeds on a push to `master`, or run by hand from `master`): signs in to Azure with GitHub OIDC, builds `portfolio:<short sha>-<UTC time>` in the registry with `az acr build`, runs `az containerapp update --container-name portfolio --image ...`, and waits until the new revision runs it. A manual run can roll back to an existing tag (`rollback_to`). Every deploy restarts the container app Blog Writer shares, so a deploy-freeze check refuses to start inside Blog Writer's publish windows (Monday 08:30-09:30 and Tuesday-Thursday 09:30-12:30, America/New_York): re-run after the window, or run the workflow by hand with `force` (`scripts/deploy-aca.sh --force` from a laptop).

The job runs in the **`deploy`** environment: the federated credential of the **portfolio-deploy** managed identity trusts `repo:<owner>/portfolio:environment:deploy` (any other subject fails the sign-in). Settings → Environments → `deploy`:

| Kind | Name | Value |
|---|---|---|
| Secret | `AZURE_CLIENT_ID` | Client ID of the portfolio-deploy managed identity |
| Secret | `AZURE_TENANT_ID` | Entra tenant ID |
| Secret | `AZURE_SUBSCRIPTION_ID` | Subscription of the registry and the container app |
| Variable | `ACR_NAME` | The shared container registry |
| Variable | `RESOURCE_GROUP` | Resource group of the container app |
| Variable | `CONTAINER_APP` | The Blog Writer v2 container app |

Restrict the environment's deployment branches to `master`: the identity can push to the whole registry and update the whole container app.

Blog Writer's Terraform (`infra/v2`) creates both identities: **portfolio-deploy** (AcrPush and Container Registry Tasks Contributor on the registry, Container Apps Contributor on the app) and the site's runtime identity (Cosmos DB Built-in Data Reader on `published-blogs`, Storage Blob Data Reader on `published`; attached to the app and named by `AZURE_CLIENT_ID`). It also owns the `portfolio` container's environment variables and keeps whatever image the deploy sets.

### From a laptop

```bash
az login
scripts/deploy-aca.sh --registry <registry> --resource-group <resource-group> --app <container-app>
# or ACR_NAME=... RESOURCE_GROUP=... CONTAINER_APP=... scripts/deploy-aca.sh
# with the analytics and verification IDs the workflow builds with (GA_MEASUREMENT_ID=G-... and so on)
scripts/deploy-aca.sh -r <registry> -g <resource-group> -a <container-app> --skip-build --tag <old tag>   # roll back
```

The default tag is `<git short sha>-<UTC YYYYMMDDHHMM>`; `--help` lists the options. Output is filtered for GUIDs and email addresses, like the workflow's.

### Cutting over from GitHub Pages

1. Deploy the image (above) and check the site through the app's custom domain or a hosts-file entry.
2. Bind `jatinmadan.com` and `www.jatinmadan.com` to the container app and point DNS at it (Blog Writer's README, section Portfolio). The `CNAME` file is gone from this repository.
3. Disable GitHub Pages for the repository.
4. Delete what the Pages build used: the repository variables `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `COSMOS_*` and `BLOB_*` (the deploy job now uses the `deploy` environment), and, if still present, the `COSMOS_KEY` secret. If `COSMOS_KEY` ever existed, rotate both keys of the Cosmos DB account it belonged to.

## Adding an AI Artifact

Interactive artifacts are self-contained HTML documents shown in the AI section.

1. Drop a standalone HTML file into `public/artifacts/`, e.g. `public/artifacts/my-demo.html`.
2. Register it in `content/artifacts.ts`:

   ```ts
   {
     slug: "my-demo",
     title: "My Demo",
     excerpt: "Short description shown on the card.",
     publishedAt: "2026-03-01",
     tags: ["AI"],
     file: "my-demo.html",
   }
   ```

3. It automatically appears in `/ai` (and `/blog`), and opens at `/ai/my-demo` in the sandboxed viewer after the next deploy.

## Résumé (`/resume.pdf`)

`public/resume.pdf` is generated from the site's own facts and never edited by hand: `src/lib/profile.ts` and the three apps of `src/lib/work.ts`, nothing else (`scripts/resume/content.ts` says what goes in). The header, the small-screen menu, `/about` (At a glance) and `/contact` link it as **Résumé (PDF)** (`RESUME_PATH`), opening in a new tab. Two US Letter pages in the site's light style:

- **Header**: the name, the job titles and employer, city and state, the site, LinkedIn, GitHub and the public email. No phone number.
- **Summary** (three lines): the years since the career began, the focus areas and the Okta-to-Entra migration.
- **Experience**: every role exactly as `EXPERIENCE` has it (title, place and period, in its order); the current role with its first five highlights (the ones `/about` shows open), each earlier role with its one-line description.
- **Selected work**: the three apps (address, tagline, stack, source).
- **Certifications**: as `isActive` sees them on the day the PDF is made, the current ones first (newest first), then the expired ones, each marked "expired in <year>" (as `/about` labels them), each linked to its Credly badge.
- **Education** and **Publications** (each paper linked to its DOI where it has one).

```bash
npx playwright-core install chromium-headless-shell   # once
npm run build:resume                                   # the facts as of today (UTC); commit public/resume.pdf
npm run build:resume -- --as-of 2026-11-28             # the PDF of another day, again (same bytes)
```

`scripts/build-resume.mjs` lays the content out as print HTML (`scripts/resume/template.ts`), prints it with Playwright's Chromium (`playwright-core`, pinned) with nothing to fetch, and finishes it with `scripts/resume/pdf.ts`, a small reader for the PDFs Chromium writes: Chromium's metadata (`Creator`, `Producer`, dates) is replaced by the title "Jatin Madan — Résumé", the author and the day the facts were read (`CreationDate`). The text is Inter 4.1 (SIL Open Font License, `scripts/resume/fonts`, checked against the SHA-256 in its manifest), embedded as subsets: the system fonts the site uses cannot be shipped in a document, as for the social images. The script refuses a PDF of more than two pages, one that embeds any other font, or one whose text layer has unreadable glyphs. The same facts, day and Chromium build give the same bytes.

`npm test` (`test/resume.test.ts`) reads the committed PDF back (pages, metadata, fonts, the text in reading order, links) and works the facts out for the day in its `CreationDate`, so a change to `profile.ts` or `work.ts` without a rebuild fails, as would a phone number, "Cloud Security Senior Consultant (Current)" or a "Present" beside Advisory Solution Advisor.

## Project Structure

```
src/
  app/
    page.tsx              # Homepage (renders HomeSections)
    work/page.tsx         # The work, in full (GitHub list at runtime)
    about/page.tsx        # About (prerendered)
    topics/[pillar]/page.tsx  # Topic hubs: agents, identity, governance
    topics/[pillar]/rss.xml/route.ts  # A hub's feed
    ignite-2026/page.tsx  # The Microsoft Ignite 2026 hub
    indexnow/[key]/route.ts   # The IndexNow key file behind the /<key>.txt rewrite
    ai/
      page.tsx            # AI section listing (AI posts + artifacts)
      [slug]/page.tsx     # Repo artifact viewer (prerendered)
    blog/
      page.tsx            # Blog listing (all content; topic filters link to the hubs)
      [slug]/page.tsx     # Article (or a 308 for a renamed slug), with the bw-updated-at marker
      [slug]/pygments.css # Code highlighting for Pygments token classes
      rss.xml/route.ts    # The feed of all writing
    blog-media/[...path]/route.ts  # Post media from Blob storage
    %5Fbw/health/route.ts          # GET /_bw/health
    %5Fbw/revalidate/route.ts      # POST /_bw/revalidate
    contact/page.tsx      # Contact page
    editorial/page.tsx    # Editorial standards (prerendered)
    sitemap.ts            # Sitemap
    robots.ts             # Robots.txt
    layout.tsx            # Root layout with analytics
  proxy.ts                # /blog/<slug> of a post taken down: 410 Gone before the page
  components/             # Sections and UI (HomeSections, Hero, WorkCard, PostCard, PostImage, PostList, Morph, ...)
  lib/
    content.ts            # Unified content layer (Cosmos posts + repo artifacts), list counts
    profile.ts            # Every fact about Jatin (roles, certifications, papers, experience, tools)
    work.ts               # The work showcase
    topics.ts             # Topic hubs, the Ignite 2026 match and the hub a retired post's slug points to
    ignite2026.ts         # The Ignite 2026 announcement tracker (rows, anchors, checks)
    entry-points.ts       # The home hero's Start here and Now tracking
    editorial.ts          # The editorial standards' date and the Report an error link
    community.ts          # Community credit: the sources, their groups and the picks for each hub
    references.ts         # Footnotes -> References on article pages
    article-html.ts       # The article body: References, captions, srcsets, wide diagrams and tables that scroll,
                          # checklist boxes, citation markers
    feed.ts               # RSS: whole articles, the channel image, the site and topic feeds
    transitions.ts        # Names and types of shared-element transitions
    indexnow.ts           # The IndexNow key
    blog.ts               # Blog data for the pages: the in-process cache
    blog-sync.ts          # Loader: configuration, change detection, post-count floor, fixtures
    blog-normalize.ts     # v2 documents and the v1 fallback, redirects
    blog-contract.ts      # Ajv validation against the published-blogs v2 schema
    sanitize.ts           # rehype-sanitize schema generated from the sanitizer profile
    cosmos.ts             # Cosmos DB client (Entra ID) and queries
    blog-assets.ts        # Blob reader and media content checks
    blog-media.ts         # /blog-media responses
    revalidate.ts         # /_bw/revalidate request checks
    published-marker.ts   # The bw-updated-at meta tag
    refreshing-cache.ts   # TTL cache with one load at a time and last good value
    github.ts             # GitHub repositories (runtime, 6 h)
    sanitizer-profile.json, published-blogs.v2.schema.json  # Pinned contract copies
    analytics.ts          # Shared event tracking helpers
    structuredData.ts     # JSON-LD schema generators
content/
  artifacts.ts            # Repo-hosted AI artifact manifest
scripts/
  generate-og-image.js    # Social image, icons, feed icon and favicon.ico (prebuild)
  brand/                  # og-text.json: the images' text outlined from Inter (outline-text.mjs regenerates it)
  build-badge-images.mjs  # Certification badges from Credly -> 128 px WebP in public/badges (run by hand)
  build-work-images.mjs   # Work screenshots (desktop and phone) -> responsive WebP in public/work (run by hand; the capture commands are in its header)
  build-resume.mjs        # public/resume.pdf from profile.ts and work.ts (npm run build:resume, by hand)
  resume/                 # Its content, print template, PDF reader and the Inter faces it embeds
  prune-standalone.mjs    # postbuild: the sources and fixtures the proxy's trace pulls in leave .next/standalone
  deploy-aca.sh           # Build in ACR and roll out the portfolio container
test/
  *.test.ts               # node:test suites
  standalone.smoke.mjs    # Smoke test of the built server
  fixtures/xss/           # XSS corpus copied from the Blog Writer contracts
  fixtures/blog/          # Fixture documents and media (BLOG_SOURCE=fixtures)
public/
  artifacts/              # Standalone HTML artifact files
  resume.pdf              # The résumé (generated: see Résumé)
  ...                     # Other static assets (images, og-image)
start.mjs                 # Starts the standalone server on PORTFOLIO_BIND:PORT
Dockerfile, .dockerignore # The container image
```

## Analytics

Analytics are optional and initialized globally via `AnalyticsProvider` (loaded when the page is idle, no inline scripts) and tracked through `src/lib/analytics.ts`; server-rendered links carry `data-track-*` attributes and clicks are tracked by delegation:

- **Google Analytics 4 (GA4)** when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set
- **Microsoft Clarity** when `NEXT_PUBLIC_CLARITY_PROJECT_ID` is set

**Tracked events:** `cta_click`, `project_view`, `project_detail_view`, `blog_read`, `blog_shared`, `social_click`, `filter_used`, `section_view`, `work_visit`, `work_source`

### Troubleshooting Analytics

1. **Check environment variables**: `NEXT_PUBLIC_GA_MEASUREMENT_ID` and `NEXT_PUBLIC_CLARITY_PROJECT_ID` are inlined at build time: set them in `.env` (local) or for the image build.
2. **Verify script loading**: Open DevTools → Network tab. Confirm requests to `googletagmanager.com` (GA4) and `clarity.ms` (Clarity).
3. **Test events in real-time**: GA4 Realtime report → Events. Clarity Recordings → filter by session.
4. **Disable ad blockers**: Extensions like uBlock Origin block analytics. Test in Incognito mode.

## SEO

- **Open Graph + Twitter Card** metadata on all pages, with a real **PNG social image** (`public/og-image.png`, 1200×630) generated at build time via `scripts/generate-og-image.js` (uses `sharp`): in the site's light style, a white card on mist with the name, one line on the work, the address and the guilloche monogram, and no more text than that. Its text is pre-outlined from Inter (SIL Open Font License; the system fonts the site uses cannot be shipped in an image) into `scripts/brand/og-text.json`, so the image is the same on any build machine. Blog posts use their own 1200×630 PNG `ogImage` from Blog Writer when they have one. PNG is used instead of SVG because most social platforms don't render SVG previews.
- **Titles and canonicals**: the root title template is `%s · Jatin Madan`; every page sets its own title, description and canonical through `pageMetadata()` (`src/lib/seo.ts`). `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and `NEXT_PUBLIC_BING_SITE_VERIFICATION` add the search consoles' verification tags when set. Every indexable page carries `robots: index, follow, max-image-preview:large` (the root layout); a `noindex` page replaces it.
- **JSON-LD structured data** (native `<script type="application/ld+json">` in the server-rendered HTML, with `<`, `>` and `&` escaped):
  - `Person` (`/#person`) + `WebSite` (`/#website`) on all pages, both with `publishingPrinciples` pointing at `/editorial`; a `WebPage` about the Person on the homepage; `WebPage` on `/editorial`
  - `BlogPosting` + `BreadcrumbList` (Home, Writing, the post's topic hub) on blog posts, and a second trail (Home, Writing, Ignite 2026) for Ignite 2026 posts. The `BlogPosting` has an `@id`, as its `image` the hero illustration's crops first (16x9, 4x3 and 1x1 `ImageObject`s with their sizes, the shapes Google's article and Discover thumbnails take), then the whole illustration, which is also the page's `primaryImageOfPage` (not the social card: it is text, which Google's Discover guidance keeps out of schema.org markup, so it stays the `og:image` and `twitter:image` and is the `image` only of a post without an illustration), its sources as `citation` with their publishers and dates, a `CorrectionComment` for each dated correction, `isPartOf` the site and its topic hub, `author.url` `/about`, and `publishingPrinciples`. `TechArticle` was considered: schema.org accepts it, but Google's Article rich results only name `Article`, `NewsArticle` and `BlogPosting`, so posts stay `BlogPosting`
  - `ProfilePage` on `/about` (its `mainEntity` the Person, with `dateCreated` and `dateModified` from `PROFILE_PAGE_CREATED` and `PROFILE_UPDATED` in `src/lib/profile.ts`; the sitemap dates `/about` by the same day)
  - `CreativeWork` + `BreadcrumbList` on AI artifacts
  - `CollectionPage` (with `about` on the hubs) + `ItemList` on the blog, the topic hubs, Ignite 2026, the work and the AI section. `BreadcrumbList` only where the page shows its trail (articles, topic hubs, AI artifacts): the pages in the main navigation (`/work`, `/blog`, `/ignite-2026`, `/about`, `/contact`, `/ai`, `/editorial`) show no breadcrumbs, so they carry none, as Google asks
- **PWA web manifest** (`/manifest.webmanifest`) with icons and theme color for mobile SEO.
- **Favicon + Apple touch icon**: `src/app/favicon.ico` (16, 32 and 48 px) and real PNGs (`public/icon.png`, `public/apple-icon.png`, full bleed for iOS) wired via metadata `icons`, all from the same pipeline; `public/feed-icon.png` (144 px) is the RSS channel image.
- **Sitemap** covering static pages, the topic hubs that have posts (an empty hub is `noindex`) and Ignite 2026 (dated by their newest post, or the tracker's last change), blog posts whose canonical URL is their own page, and AI artifacts, rendered on request; no `changefreq` or `priority` (search engines ignore both). `lastmod` is only a date the site can vouch for: the home page, `/blog` and `/ai` by their newest entry, posts by their last update, `/editorial` by its own date; `/about` by `PROFILE_UPDATED`; the pages with none (`/work`, `/contact`) carry no `lastmod` rather than the time of the request.
- **IndexNow** key file at `/<INDEXNOW_KEY>.txt` (see [IndexNow](#indexnow)).
- **RSS feeds** with whole articles: all writing (posts + artifacts) and one per topic hub, with categories (see [Blog](#blog-blog-topic-hubs-and-ignite-2026)).
- `robots.txt` allows everything but `/_bw/` and `/studio` (the owner-only Blog Writer behind the gateway; no page links it).

Branding images are regenerated on every build via the `prebuild` npm script. Run `npm run generate-images` to regenerate them manually.

## Configuration Files

- `next.config.ts` — Standalone output, no `X-Powered-By`, unoptimized images (post images bring their own width variants: see [Images](#images-srcsets-crops-and-wide-diagrams)), the Content-Security-Policy (the gateway sets the other security headers), and what file tracing leaves out of the server
- `start.mjs` — Starts the standalone server on `PORTFOLIO_BIND:PORT`
- `Dockerfile`, `.dockerignore` — The container image
- `eslint.config.mjs` — ESLint configuration
- `tsconfig.json` — TypeScript configuration
- `scripts/generate-og-image.js` — Generates `og-image.png`, `icon.png`, `apple-icon.png`, `feed-icon.png` and `src/app/favicon.ico` (runs on `prebuild`)
