/**
 * Turns published-blogs documents into the snapshot the pages render.
 *
 * - v2 documents (schemaVersion 2) are validated against the contract schema, then checked for the
 *   reader-side invariants that matter to this site (id == slug, media listed in assets, toc equal
 *   to the headings). Any violation fails the build: GitHub Pages keeps serving the last good build.
 * - Legacy v1 documents (no schemaVersion) count as published until the Blog Writer migration
 *   (Phase 9) rewrites them; they are read with a v1 fallback.
 * - Nothing future-dated or non-published is rendered. Redirect stubs become redirect pages only
 *   when their target is a rendered post; unpublished tombstones render nothing.
 *
 * Runs in Node directly (scripts/sync-blog.ts, node:test), so imports carry explicit extensions.
 */
import { validateV2Document } from "./blog-contract.ts";
import type {
  BlogPost,
  BlogRedirect,
  Citation,
  Correction,
  HeroImage,
  OgImage,
  Seo,
  Series,
  TocEntry,
} from "./blog-types.ts";
import { formatUtcTimestamp } from "./blog-types.ts";
import { renderArticleHtml } from "./sanitize.ts";

export interface AssetRef {
  slug: string;
  /** /blog-media/<slug>/<file>: where the page references it and where it is copied to. */
  path: string;
  /** <slug>/<file> in the private Blob container. */
  blob: string;
  sha256: string;
  /** The document's ogImage: must be a 1200x630 PNG. */
  isOgImage: boolean;
}

/** The subset of a v2 document this site reads (the schema has validated it before the cast). */
interface V2Document {
  id: string;
  slug: string;
  schemaVersion: 2;
  status: "published" | "redirect" | "unpublished";
  redirectTo?: string;
  title?: string;
  excerpt?: string;
  htmlContent?: string;
  sourceUrl?: string;
  publishedAt?: string;
  updatedAt: string;
  tags?: string[];
  pillar?: string;
  format?: string;
  series?: Series;
  heroImage?: HeroImage;
  ogImage?: OgImage;
  assets?: Array<{ path: string; blob: string; sha256: string }>;
  readingTimeMinutes?: number;
  wordCount?: number;
  toc?: TocEntry[];
  citations?: Citation[];
  corrections?: Correction[];
  canonicalUrl?: string;
  seo?: Seo;
}

export interface ProcessedDocuments {
  /** Renderable posts, newest first. */
  posts: BlogPost[];
  /** Redirect stubs whose target is one of `posts`. */
  redirects: BlogRedirect[];
  /** Every asset of every rendered v2 post. */
  assets: AssetRef[];
  /** Contract violations. Non-empty means the build must fail. */
  errors: string[];
  /** Documents that are not rendered, and clean-ups applied to legacy documents. */
  notices: string[];
  counts: {
    v2: number;
    legacy: number;
    redirects: number;
    skipped: number;
  };
}

const MEDIA_PREFIX = "/blog-media/";
/** Legacy slugs become /blog/<slug> paths and out/ file names: keep them to safe characters. */
const LEGACY_SLUG = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/u;
const LEGACY_SLUG_MAX = 200;
const ZONELESS_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/u;
const ACRONYMS = new Set(["ai", "api", "aws", "gcp", "iam", "llm", "mcp", "sre"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function label(doc: unknown): string {
  if (isRecord(doc)) {
    const name = typeof doc.slug === "string" ? doc.slug : typeof doc.id === "string" ? doc.id : undefined;
    if (name) return JSON.stringify(name.slice(0, 120));
  }
  return "(document without id)";
}

/** "agent-security" -> "Agent Security", "ai" -> "AI". */
export function humanizeSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => (ACRONYMS.has(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

/** Normalizes a v1 timestamp (Python isoformat(), microseconds, +00:00) to the contract's form. */
export function parseLegacyTimestamp(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const text = value.trim();
  const millis = Date.parse(ZONELESS_TIMESTAMP.test(text) ? `${text}Z` : text);
  return Number.isNaN(millis) ? undefined : formatUtcTimestamp(new Date(millis));
}

function sameHeadings(toc: TocEntry[], headings: TocEntry[]): boolean {
  return (
    toc.length === headings.length &&
    toc.every((entry, index) => entry.id === headings[index].id && entry.level === headings[index].level)
  );
}

function v2Post(doc: V2Document, now: Date, out: ProcessedDocuments): BlogPost | null {
  const slug = doc.slug;
  const where = `document ${JSON.stringify(slug)}`;
  if (doc.id !== slug) {
    out.errors.push(`${where}: id ${JSON.stringify(doc.id)} must equal slug`);
    return null;
  }
  if (doc.status !== "published") {
    out.notices.push(`${where}: status ${doc.status} is not rendered`);
    out.counts.skipped += 1;
    return null;
  }
  // The schema requires these on published documents.
  const publishedAt = doc.publishedAt as string;
  if (Date.parse(publishedAt) > now.getTime()) {
    out.notices.push(`${where}: publishedAt ${publishedAt} is in the future; not rendered yet`);
    out.counts.skipped += 1;
    return null;
  }

  const errorsBefore = out.errors.length;
  const assetPaths = new Set<string>();
  const assets: AssetRef[] = [];
  for (const asset of doc.assets ?? []) {
    if (asset.path !== `${MEDIA_PREFIX}${asset.blob}` || !asset.blob.startsWith(`${slug}/`)) {
      out.errors.push(
        `${where}: asset ${JSON.stringify(asset.path)} must be ${MEDIA_PREFIX}${slug}/<file> with blob ${slug}/<file> (the same file)`
      );
    } else if (assetPaths.has(asset.path)) {
      out.errors.push(`${where}: asset ${JSON.stringify(asset.path)} is listed twice`);
    }
    assetPaths.add(asset.path);
    assets.push({ slug, ...asset, isOgImage: asset.path === doc.ogImage?.url });
  }
  for (const [field, image] of [
    ["heroImage", doc.heroImage],
    ["ogImage", doc.ogImage],
  ] as const) {
    if (image && image.url.startsWith("/") && !assetPaths.has(image.url)) {
      out.errors.push(`${where}: ${field}.url ${JSON.stringify(image.url)} is site-relative but not in assets`);
    }
  }

  const rendered = renderArticleHtml(doc.htmlContent as string);
  for (const reference of rendered.mediaReferences) {
    if (!assetPaths.has(reference)) {
      out.errors.push(`${where}: htmlContent references ${JSON.stringify(reference)}, which is not in assets`);
    }
  }
  const toc = doc.toc ?? [];
  if (!sameHeadings(toc, rendered.headings)) {
    out.errors.push(`${where}: toc does not list the h2/h3 headings of the sanitized htmlContent`);
  }
  if (out.errors.length > errorsBefore) return null;

  out.assets.push(...assets);
  out.counts.v2 += 1;
  return {
    id: doc.id,
    slug,
    title: doc.title as string,
    excerpt: doc.excerpt as string,
    publishedAt,
    updatedAt: doc.updatedAt,
    schemaVersion: 2,
    type: "article",
    category: doc.pillar ? humanizeSlug(doc.pillar) : undefined,
    tags: doc.tags ?? [],
    sourceUrl: doc.sourceUrl,
    pillar: doc.pillar,
    format: doc.format,
    series: doc.series,
    heroImage: doc.heroImage,
    ogImage: doc.ogImage,
    readingTimeMinutes: doc.readingTimeMinutes,
    wordCount: doc.wordCount,
    canonicalUrl: doc.canonicalUrl,
    seo: doc.seo,
    htmlContent: rendered.html,
    toc,
    citations: doc.citations ?? [],
    corrections: doc.corrections ?? [],
  };
}

function legacyPost(doc: Record<string, unknown>, now: Date, out: ProcessedDocuments): BlogPost | null {
  const where = `legacy document ${label(doc)}`;
  const slug = doc.slug;
  if (typeof slug !== "string" || slug.length > LEGACY_SLUG_MAX || !LEGACY_SLUG.test(slug)) {
    out.errors.push(`${where}: slug must be lowercase letters, digits, '-' or '_' (at most ${LEGACY_SLUG_MAX})`);
    return null;
  }
  if (doc.id !== slug) {
    out.errors.push(`${where}: id must equal slug`);
    return null;
  }
  if (doc.status !== undefined && doc.status !== "published") {
    out.notices.push(`${where}: status ${JSON.stringify(doc.status)} is not rendered`);
    out.counts.skipped += 1;
    return null;
  }
  const title = typeof doc.title === "string" ? doc.title.replace(/\s+/gu, " ").trim() : "";
  const html = typeof doc.htmlContent === "string" ? doc.htmlContent : "";
  const publishedAt = parseLegacyTimestamp(doc.publishedAt);
  const problems = [
    title ? null : "title is missing",
    html.trim() ? null : "htmlContent is missing",
    publishedAt ? null : `publishedAt ${JSON.stringify(doc.publishedAt)} is not a timestamp`,
  ].filter((problem): problem is string => problem !== null);
  if (problems.length > 0 || !publishedAt) {
    out.errors.push(`${where}: ${problems.join("; ")}`);
    return null;
  }
  if (Date.parse(publishedAt) > now.getTime()) {
    out.notices.push(`${where}: publishedAt ${publishedAt} is in the future; not rendered yet`);
    out.counts.skipped += 1;
    return null;
  }

  const rendered = renderArticleHtml(html, { legacy: true });
  for (const note of rendered.notes) out.notices.push(`${where}: ${note}`);
  const tags = Array.isArray(doc.tags)
    ? [...new Set(doc.tags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim()))].filter(Boolean)
    : [];
  const sourceUrl =
    typeof doc.sourceUrl === "string" && /^https?:\/\/\S+$/u.test(doc.sourceUrl.trim()) ? doc.sourceUrl.trim() : undefined;
  const category = typeof doc.category === "string" && doc.category.trim() ? doc.category.trim() : undefined;
  const updatedAt = parseLegacyTimestamp(doc.updatedAt);

  out.counts.legacy += 1;
  return {
    id: slug,
    slug,
    title,
    excerpt: typeof doc.excerpt === "string" ? doc.excerpt.replace(/\s+/gu, " ").trim() : "",
    publishedAt,
    updatedAt: updatedAt && updatedAt >= publishedAt ? updatedAt : undefined,
    schemaVersion: 1,
    type: doc.type === "artifact" ? "artifact" : "article",
    category,
    tags,
    sourceUrl,
    htmlContent: rendered.html,
    toc: rendered.headings,
    citations: [],
    corrections: [],
  };
}

function compareNewestFirst(a: BlogPost, b: BlogPost): number {
  if (a.publishedAt !== b.publishedAt) return a.publishedAt < b.publishedAt ? 1 : -1;
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

/**
 * @param renderable documents returned by the renderable query (published v2 and legacy, publishedAt <= now)
 * @param redirectStubs documents returned by the redirect query (status = redirect)
 */
export function processDocuments(renderable: unknown[], redirectStubs: unknown[], now: Date): ProcessedDocuments {
  const out: ProcessedDocuments = {
    posts: [],
    redirects: [],
    assets: [],
    errors: [],
    notices: [],
    counts: { v2: 0, legacy: 0, redirects: 0, skipped: 0 },
  };

  for (const doc of renderable) {
    if (!isRecord(doc)) {
      out.errors.push("a returned document is not a JSON object");
      continue;
    }
    if (doc.schemaVersion === undefined) {
      const post = legacyPost(doc, now, out);
      if (post) out.posts.push(post);
      continue;
    }
    const problems = validateV2Document(doc);
    if (problems.length > 0) {
      out.errors.push(...problems.map((problem) => `document ${label(doc)}: ${problem}`));
      continue;
    }
    const post = v2Post(doc as unknown as V2Document, now, out);
    if (post) out.posts.push(post);
  }

  const stubs: BlogRedirect[] = [];
  for (const doc of redirectStubs) {
    const problems = validateV2Document(doc);
    if (problems.length > 0) {
      out.errors.push(...problems.map((problem) => `redirect stub ${label(doc)}: ${problem}`));
      continue;
    }
    const stub = doc as unknown as V2Document;
    if (stub.status !== "redirect" || !stub.redirectTo) {
      out.errors.push(`document ${label(doc)}: returned by the redirect query without status redirect`);
    } else if (stub.id !== stub.slug || stub.redirectTo === stub.slug) {
      out.errors.push(`redirect stub ${label(doc)}: id must equal slug and redirectTo must name another document`);
    } else {
      stubs.push({ slug: stub.slug, redirectTo: stub.redirectTo, updatedAt: stub.updatedAt });
    }
  }

  const seen = new Set<string>();
  for (const slug of [...out.posts.map((post) => post.slug), ...stubs.map((stub) => stub.slug)]) {
    if (seen.has(slug)) out.errors.push(`slug ${JSON.stringify(slug)} is used by more than one document`);
    seen.add(slug);
  }

  const postSlugs = new Set(out.posts.map((post) => post.slug));
  for (const stub of stubs) {
    if (postSlugs.has(stub.redirectTo)) {
      out.redirects.push(stub);
      out.counts.redirects += 1;
    } else {
      // The contract: a missing or non-published redirect target is a 404.
      out.notices.push(
        `redirect ${JSON.stringify(stub.slug)} -> ${JSON.stringify(stub.redirectTo)}: target is not a rendered post; no page (404)`
      );
      out.counts.skipped += 1;
    }
  }

  out.posts.sort(compareNewestFirst);
  out.redirects.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  return out;
}
