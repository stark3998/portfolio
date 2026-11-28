/**
 * Types shared by the blog build step (scripts/sync-blog.ts, which reads Cosmos DB and writes
 * .blog-build/snapshot.json) and the Next.js pages (src/lib/blog.ts, which read that snapshot).
 *
 * Documents follow the published-blogs v2 contract (src/lib/published-blogs.v2.schema.json);
 * legacy v1 documents (no schemaVersion) are mapped onto the same shape with empty v2 lists.
 */

export type BlogSource = "cosmos" | "fixtures";

export interface TocEntry {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface Citation {
  id: string;
  title: string;
  url: string;
  publisher?: string;
  date?: string;
}

export interface Correction {
  /** YYYY-MM-DD */
  date: string;
  note: string;
}

export interface Series {
  id: string;
  title: string;
  part: number;
  total?: number;
}

export interface HeroImage {
  url: string;
  alt: string;
  width: number;
  height: number;
}

export interface OgImage {
  /** A 1200x630 PNG: site-relative (/blog-media/...) or https. */
  url: string;
  width: number;
  height: number;
}

export interface Seo {
  metaTitle?: string;
  metaDescription?: string;
}

export interface BlogPostMeta {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** UTC, YYYY-MM-DDTHH:MM:SSZ (legacy timestamps are normalized to this form). */
  publishedAt: string;
  updatedAt?: string;
  /** 2 for contract documents, 1 for legacy documents without schemaVersion. */
  schemaVersion: 1 | 2;
  /** Legacy documents may be interactive artifacts; v2 documents are always articles. */
  type: "article" | "artifact";
  /** Display category: the legacy category field, or the humanized v2 pillar. */
  category?: string;
  tags: string[];
  sourceUrl?: string;
  pillar?: string;
  format?: string;
  series?: Series;
  heroImage?: HeroImage;
  ogImage?: OgImage;
  readingTimeMinutes?: number;
  wordCount?: number;
  canonicalUrl?: string;
  seo?: Seo;
}

export interface BlogPost extends BlogPostMeta {
  /** Sanitized at build time with the shared sanitizer profile (src/lib/sanitize.ts). */
  htmlContent: string;
  toc: TocEntry[];
  citations: Citation[];
  corrections: Correction[];
}

export interface BlogRedirect {
  /** Old slug: /blog/<slug> becomes a stub page that redirects to /blog/<redirectTo>. */
  slug: string;
  redirectTo: string;
  updatedAt: string;
}

export interface BlogSnapshot {
  snapshotVersion: 1;
  generatedAt: string;
  source: BlogSource;
  /** Cosmos container the posts came from (or "fixtures"). */
  container: string;
  /** Renderable posts, newest first. */
  posts: BlogPost[];
  /** Redirect stubs whose target is one of `posts`. */
  redirects: BlogRedirect[];
}

export const SNAPSHOT_VERSION = 1;
export const SNAPSHOT_RELATIVE_PATH = ".blog-build/snapshot.json";
export const DEFAULT_COSMOS_CONTAINER = "published-blogs";
export const DEFAULT_BLOB_CONTAINER = "published";

/** The contract's timestamp form, YYYY-MM-DDTHH:MM:SSZ (fixed width: string order is time order). */
export function formatUtcTimestamp(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/u, "Z");
}
