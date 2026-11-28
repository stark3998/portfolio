# Jatin Madan — Portfolio

Personal portfolio and blog built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS 4**, and **Framer Motion**. Statically exported and deployed to **GitHub Pages**.

Production domain: **https://jatinmadan.com**

## Pages & Sections

### Homepage (`/`)
- **Hero** — Animated intro with particle background, floating security icons, and role titles (Engineering Manager 2 · Enterprise AI Program Architect, Enterprise AI Security & Identity Governance, 11x Microsoft Certified · 2x Claude Certified)
- **About** — Overview with stats (11 certifications, 7+ years experience, 5 research publications, CIS/MCSB/CISA frameworks) and four focus areas: Cloud Security Architecture, Identity Modernization, Data & Reporting, DevSecOps & Compliance
- **Tech Stack** — Categorized skill grid centered on identity platforms, security governance, cloud infrastructure, data/reporting, and DevSecOps automation
- **Experience** — Interactive timeline covering Deloitte, UC Irvine, ZS, IIT Bombay, Aam Aadmi Party, and HPCL-Mittal Energy roles
- **Projects** — Filterable/sortable project cards focused on identity modernization, hybrid access, security assessments, IAM automation, and remediation reporting
- **Certifications** — 11 Microsoft certifications displayed as badge cards (Expert, Associate, Specialty, Fundamentals) linked to Credly
- **Research & Publications** — 5 published papers across Springer, IEEE, and CRC Press covering cryptography, digital forensics, NLP, cloud computing, and IoT

### Blog (`/blog`)
- Posts published by **Blog Writer** into **Azure Cosmos DB** (`published-blogs`), read at build time with Entra ID and merged with repo-hosted content (see [Blog pipeline](#blog-pipeline))
- Lists **everything** — written posts and interactive AI artifacts — with category filter chips
- Individual post pages with reading progress bar, table of contents sidebar, share buttons, series and reading time, hero image, corrections, and highlighted code
- Renamed posts keep their old URL as a redirect page; RSS feed at `/blog/rss.xml`

### AI (`/ai`)
- AI section surfacing **AI-tagged posts and interactive HTML artifacts**
- Artifacts are self-contained HTML documents rendered in a full-screen sandboxed `<iframe>` viewer at `/ai/<slug>`
- Artifacts are **repo-hosted now** (`public/artifacts/*.html` registered in `content/artifacts.ts`) and can be **served from Cosmos DB later** with no code changes — both sources flow through the unified content layer (`src/lib/content.ts`)

### Contact (`/contact`)
- Social links (LinkedIn, GitHub, YouTube, X/Twitter) and email contact card

## Tech Stack

| Category | Technologies |
|---|---|
| Framework | Next.js 16 (App Router, static export) |
| Language | TypeScript, React 19 |
| Styling | Tailwind CSS 4, Framer Motion |
| Blog Backend | Azure Cosmos DB + Blob Storage (Entra ID, read at build time) |
| Analytics | Google Analytics 4, Microsoft Clarity, Vercel Analytics |
| Deployment | GitHub Actions → GitHub Pages |
| Particles | tsparticles |

## Project Structure

```
src/
  app/
    page.tsx              # Homepage (renders shared HomeSections)
    ai/
      page.tsx            # AI section listing (AI posts + artifacts)
      [slug]/page.tsx     # Artifact viewer (sandboxed iframe, SSG)
    blog/
      page.tsx            # Blog listing (all content, filterable)
      [slug]/page.tsx     # Blog post or redirect stub (SSG via generateStaticParams)
      [slug]/pygments.css # Code highlighting (light/dark) for Pygments token classes
      rss.xml/route.ts    # RSS feed
    contact/page.tsx      # Contact page
    sitemap.ts            # Dynamic sitemap
    robots.ts             # Robots.txt
    layout.tsx            # Root layout with analytics
  components/
    HomeSections.tsx      # Shared homepage composition
    Hero.tsx              # Animated hero with particles
    About.tsx             # About section with stats
    TechStack.tsx         # Categorized skill grid
    Experience.tsx        # Timeline component
    Projects.tsx          # Filterable project grid
    ProjectCard.tsx       # Project card component
    ProjectModal.tsx      # Project detail modal
    Certifications.tsx    # Certification badge grid
    Research.tsx          # Publications list
    JsonLd.tsx            # JSON-LD <script> with "<" escaped
    ContentCard.tsx       # Blog/AI content card
    ContentGrid.tsx       # Filterable content grid
    ArtifactViewer.tsx    # Full-screen sandboxed artifact iframe
    Navbar.tsx            # Navigation bar
    Footer.tsx            # Site footer
    ReadingProgress.tsx   # Blog reading progress bar
    TableOfContents.tsx   # Blog sidebar TOC
    ShareButtons.tsx      # Social share buttons
    ParticleBackground.tsx # tsparticles background
    AnalyticsProvider.tsx # GA4 + Vercel analytics
    SectionWrapper.tsx    # Reusable section container
  lib/
    content.ts            # Unified content layer (Cosmos + repo artifacts)
    blog.ts               # Blog data for the pages (reads .blog-build/snapshot.json)
    blog-sync.ts          # Build step: Cosmos -> validate -> sanitize -> media -> snapshot
    cosmos.ts             # Cosmos DB client (Entra ID) and queries
    blog-assets.ts        # Blob media download with SHA-256 verification
    blog-normalize.ts     # v2 documents and the v1 fallback, redirects
    blog-contract.ts      # Ajv validation against the published-blogs v2 schema
    blog-manifest.ts      # Post-count floor (content/blog-manifest.json)
    sanitize.ts           # rehype-sanitize schema generated from the sanitizer profile
    sanitizer-profile.json, published-blogs.v2.schema.json  # Pinned contract copies
    analytics.ts          # Shared event tracking helpers
    structuredData.ts     # JSON-LD schema generators
  hooks/
    useScrollTracking.ts  # Intersection observer for section tracking
content/
  artifacts.ts            # Repo-hosted AI artifact manifest
  blog-manifest.json      # Post-count floor for the blog build
scripts/
  sync-blog.ts            # Blog build step (runs in prebuild)
test/
  *.test.ts               # node:test suites (sanitizer XSS corpus, blog pipeline)
  fixtures/xss/           # XSS corpus copied from the Blog Writer contracts
  fixtures/blog/          # Offline fixture documents and media (BLOG_SOURCE=fixtures)
public/
  artifacts/              # Standalone HTML artifact files
  ...                     # Other static assets (images, og-image)
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `COSMOS_ENDPOINT` | Yes (build) | Cosmos DB account endpoint of Blog Writer v2, `https://<account>.documents.azure.com:443/` |
| `COSMOS_DATABASE` | Yes (build) | Cosmos DB database (`blog-writer`) |
| `COSMOS_CONTAINER` | No | Container to read; default `published-blogs` (the preview workflow uses `published-blogs-staging`) |
| `BLOB_ENDPOINT` | Yes (build) | Blob endpoint of the Blog Writer storage account, `https://<account>.blob.core.windows.net/` |
| `BLOB_CONTAINER` | No | Private container holding post media; default `published` |
| `BLOG_SOURCE` | No | `cosmos` (default) or `fixtures` for an offline build from `test/fixtures/blog` |
| `ALLOW_POST_DROP` | No | `1` accepts a sharp drop in the post count for one build (see [Post-count floor](#post-count-floor)) |

- `BLOG_MAX_POSTS` (optional, default 50): how many posts the site renders, newest first. The v2 database holds every migrated post; raise it (or set 0 for all) when you want older posts back on the site.
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical site URL for metadata/sitemap |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Optional | Google Analytics 4 Measurement ID |
| `NEXT_PUBLIC_CLARITY_PROJECT_ID` | Optional | Microsoft Clarity project ID |

There is no Cosmos DB key: the build signs in with **Entra ID** (`DefaultAzureCredential`). Server-side variables are only used at build time and are **never** exposed to the browser. Only `NEXT_PUBLIC_*` variables are bundled client-side.

## Local Development

```bash
npm install
BLOG_SOURCE=fixtures npm run blog:sync   # or `az login` and the COSMOS_*/BLOB_* variables, then npm run blog:sync
npm run dev
```

Open `http://localhost:3000`. Blog pages read the snapshot that `npm run blog:sync` writes to `.blog-build/` (`npm run build` creates it automatically).

```bash
npm test    # node:test suites: sanitizer XSS corpus, blog pipeline
npm run lint
```

## Build & Deploy

```bash
npm run build                          # Generates the static site in out/ (needs Azure access, see below)
BLOG_SOURCE=fixtures npm run build     # Offline build from the committed fixtures (never deploy it)
```

Without the Cosmos/Blob configuration the build **fails** and lists the missing variables; it never publishes an empty blog.

Deployment is automated via GitHub Actions (`.github/workflows/deploy.yml`). On push to `master` (or a manual run, which Blog Writer also dispatches after publishing):
1. Installs dependencies and runs `npm test`
2. Signs in to Azure with GitHub OIDC (`azure/login`, portfolio-build identity; no stored secret)
3. Builds: `prebuild` runs the blog step (read, validate, sanitize, copy media), then `next build`
4. Uploads the `out/` directory and deploys it to GitHub Pages

`.github/workflows/preview.yml` (manual only) builds the same site from `published-blogs-staging` and uploads it as a workflow artifact; it never deploys.

## Blog pipeline

`scripts/sync-blog.ts` runs before `next build` (`prebuild`) and writes `.blog-build/snapshot.json`, which the pages read:

1. **Read** every renderable document of `COSMOS_CONTAINER` (published v2 documents and legacy v1 documents whose `publishedAt` has passed), plus redirect stubs, paginating to the end (no 50-post cap). Authentication is Entra ID only: `DefaultAzureCredential`, which uses the `az login` session (in CI, the one `azure/login` creates).
2. **Validate** every v2 document against the pinned contract (`src/lib/published-blogs.v2.schema.json`, Ajv 2020-12, strict) and the reader-side invariants (id equals slug, media listed in `assets`, `toc` equal to the headings). Any violation fails the build; GitHub Pages keeps serving the last good build.
3. **Sanitize** every `htmlContent` (v2 and legacy) with a `rehype-sanitize` schema generated from the pinned sanitizer profile (`src/lib/sanitizer-profile.json`, `clobberPrefix: ''`). Legacy v1 pages also lose their v1 frontmatter banner and `/api/images` links (those images never existed on this site).
4. **Copy media**: every `assets[]` entry is downloaded from the private Blob container into `public/blog-media/<slug>/…` and checked against its SHA-256 (a mismatch fails the build); SVGs must carry nothing active. Pages reference `/blog-media/…` on this origin.
5. Future-dated and unpublished documents never render. `status: "redirect"` stubs become `/blog/<old-slug>` pages with a meta refresh and `rel=canonical` to the new slug, provided the target is a rendered post (otherwise a 404). Posts use their 1200×630 PNG `ogImage`, falling back to `public/og-image.png`.

The contract copies and `test/fixtures/xss` are pinned to Blog Writer commit `aae7232626fa7ff6a914ad954f902985cf3ae435` (see the `$comment` in each JSON file). Update them by copying the files again, never by editing them here.

### Post-count floor

`content/blog-manifest.json` records how many posts each container returned in the last recorded build. A build that gets fewer than `max(1, 50%)` of that count fails, naming the missing slugs, so a wrong account or an empty container can never wipe the blog. Successful builds rewrite the file, but CI never commits it: commit it after a local build, or copy the updated JSON from the deploy job's summary.

If a drop is intended, run the deploy workflow manually with **allow_post_drop** checked (or set `ALLOW_POST_DROP=1` locally), then commit the updated manifest so later builds use the new floor. The committed manifest starts at the 50 posts the site served before this pipeline: the first build against the new Blog Writer v2 account fails until the existing posts have been migrated there, or until you accept the drop.

### Azure and GitHub setup (OIDC)

Blog Writer's Terraform (`infra/v2`) creates the **portfolio-build** managed identity with a federated credential for `repo:<owner>/portfolio:ref:refs/heads/master`, **Cosmos DB Built-in Data Reader** on `published-blogs` and `published-blogs-staging`, and **Storage Blob Data Reader** on the `published` blob container. Nothing else.

Set these **repository variables** (Settings → Secrets and variables → Actions → Variables). They are not secrets, but keep them out of files in this public repository:

| Variable | Value |
|---|---|
| `AZURE_CLIENT_ID` | Client ID of the portfolio-build managed identity |
| `AZURE_TENANT_ID` | Entra tenant ID |
| `AZURE_SUBSCRIPTION_ID` | Optional. The build needs no subscription (`allow-no-subscriptions: true`); if set, the identity must be able to see it or the sign-in fails |
| `COSMOS_ENDPOINT`, `COSMOS_DATABASE` | The Blog Writer v2 Cosmos DB account endpoint and `blog-writer` |
| `BLOB_ENDPOINT` | The Blog Writer v2 storage account blob endpoint |
| `COSMOS_CONTAINER`, `BLOB_CONTAINER` | Optional overrides of `published-blogs` and `published` |

Use repository variables, not environment variables: the build job must not declare an `environment:`, because that changes the OIDC subject to `environment:<name>` and the federated credential no longer matches. For the same reason, run the preview workflow from `master`.

The preview artifact contains staging content. This repository is public, so any signed-in GitHub user can download it while it exists (one day).

### Migrating from the Cosmos DB key

1. Set the repository variables above and run the deploy workflow; check the build log (post count, media) and the site.
2. **Delete the `COSMOS_KEY` repository secret** (and the old `COSMOS_ENDPOINT` / `COSMOS_DATABASE` secrets, which the workflow no longer reads).
3. **Rotate both account keys of the old Cosmos DB account** that `COSMOS_KEY` belonged to. That key is a full account key, so first check which other applications use that account and update them to the new key.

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

3. It automatically appears in `/ai` (and `/blog`), and opens at `/ai/my-demo` in the sandboxed viewer.

Later, the same content can be published from Azure Cosmos DB (set `type: "artifact"` on the document) instead of the repo — no code changes required.

## Analytics

Analytics are initialized globally via `AnalyticsProvider` and tracked through `src/lib/analytics.ts`:

- **Google Analytics 4 (GA4)**
- **Microsoft Clarity**
- **Vercel Analytics**

**Tracked events:** `cta_click`, `project_view`, `project_detail_view`, `blog_read`, `blog_shared`, `social_click`, `filter_used`, `section_view`

### Troubleshooting Analytics

1. **Check environment variables**: Verify `NEXT_PUBLIC_GA_MEASUREMENT_ID` and `NEXT_PUBLIC_CLARITY_PROJECT_ID` are set in `.env` (local) or GitHub Actions secrets (production).
2. **Verify script loading**: Open DevTools → Network tab. Confirm requests to `googletagmanager.com` (GA4) and `clarity.ms` (Clarity).
3. **Test events in real-time**: GA4 Realtime report → Events. Clarity Recordings → filter by session.
4. **Disable ad blockers**: Extensions like uBlock Origin block analytics. Test in Incognito mode.

## SEO

- **Open Graph + Twitter Card** metadata on all pages, with a real **PNG social image** (`public/og-image.png`, 1200×630) generated at build time via `scripts/generate-og-image.js` (uses `sharp`). Blog posts use their own 1200×630 PNG `ogImage` from Blog Writer when they have one. PNG is used instead of SVG because most social platforms don't render SVG previews.
- **JSON-LD structured data** (native `<script type="application/ld+json">` in the static HTML, with `<` escaped as `\u003c`):
  - `Person` + `WebSite` on all pages
  - `BlogPosting` + `BreadcrumbList` on blog posts
  - `CreativeWork` + `BreadcrumbList` on AI artifacts
  - `CollectionPage` + `ItemList` + `BreadcrumbList` on the AI section
- **PWA web manifest** (`/manifest.webmanifest`) with icons and theme color for mobile SEO.
- **Favicon + Apple touch icon** as real PNGs (`public/icon.png`, `public/apple-icon.png`) wired via metadata `icons`.
- **Dynamic sitemap** covering static pages, blog posts (Cosmos), and AI artifacts.
- **RSS feed** including all content (posts + artifacts) with categories.
- Canonical URLs, per-page keywords, and `robots.txt`.

Branding images are regenerated automatically on every build via the `prebuild` npm script. Run `npm run generate-images` to regenerate them manually.

## Configuration Files

- `next.config.ts` — Static export configuration for GitHub Pages custom-domain deployment
- `eslint.config.mjs` — ESLint configuration
- `tsconfig.json` — TypeScript configuration
- `scripts/generate-og-image.js` — Generates `og-image.png`, `icon.png`, and `apple-icon.png` (runs on `prebuild`)
