/**
 * Types shared by the blog loader (src/lib/blog-sync.ts, which reads Cosmos DB at request time) and
 * the Next.js pages (through src/lib/blog.ts and its in-process cache).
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

/** One rendition of a post image: a srcset candidate ("<url> <width>w"). */
export interface ImageVariant {
  url: string;
  /** Pixel width. */
  width: number;
}

/** The hero crops the contract names (assets[].crop), in the order structured data lists them. */
export const HERO_CROPS = ["16x9", "4x3", "1x1"] as const;
export type HeroCropRatio = (typeof HERO_CROPS)[number];

/** An aspect-ratio crop of the hero image: for structured data, never a srcset candidate. */
export interface HeroCrop {
  crop: HeroCropRatio;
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
  /**
   * When the content last changed (blog-normalize.ts contentModified): what "Updated", dateModified,
   * the sitemap's lastmod and the feeds show. Not the document's last write (documentUpdatedAt).
   */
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
  /**
   * The width variants of the post's images, by the path of the full-size master (the src the hero
   * and the body use): every rendition, the master included, narrowest first. Only images that have
   * variants are listed (assets[].variantOf, read by blog-normalize.ts).
   */
  imageVariants?: ReadonlyMap<string, ImageVariant[]>;
  /** Crops of the hero image (assets[].crop): 16x9, 4x3 then 1x1, as structured data lists them. */
  heroCrops?: HeroCrop[];
  readingTimeMinutes?: number;
  wordCount?: number;
  canonicalUrl?: string;
  seo?: Seo;
}

export interface BlogPost extends BlogPostMeta {
  /**
   * The document's updatedAt exactly as stored (not normalized). Article pages render it as
   * <meta name="bw-updated-at">, the marker Blog Writer's publish job polls for to see that the
   * version it just wrote is live.
   */
  documentUpdatedAt?: string;
  /** Sanitized when the document is loaded, with the shared sanitizer profile (src/lib/sanitize.ts). */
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

/**
 * A renderable document's id and version (Cosmos DB _etag; a content hash for fixtures), and the
 * few fields the sitemap needs for a post beyond the listed ones (read without processing it).
 */
export interface DocumentVersion {
  id: string;
  version: string;
  publishedAt?: string;
  /** In the contract's timestamp form (cosmos.ts versionDetails drops anything else). */
  contentModifiedAt?: string;
  corrections?: readonly { date: string }[];
  canonicalUrl?: string;
}

/** Where published-blogs documents come from: Cosmos DB (cosmos.ts) or the committed fixtures. */
export interface DocumentSource {
  description: string;
  /**
   * Renderable documents (published, publishedAt <= now), newest first, at most maxPosts (0 = all).
   * The loader asks for all of them: it processes the newest BLOG_MAX_POSTS and keeps the rest's ids
   * and versions, rendering one on demand when it is asked for (blog.ts).
   */
  listRenderable(now: Date, maxPosts: number): Promise<DocumentVersion[]>;
  /** Whole documents for these ids, in any order; ids that no longer exist are left out. */
  readDocuments(ids: string[]): Promise<unknown[]>;
  /** Every redirect stub (status redirect). */
  readRedirects(): Promise<unknown[]>;
  /** The ids of the tombstones (status unpublished): posts taken down, whose address answers 410 Gone. */
  listUnpublished(): Promise<string[]>;
}

export const DEFAULT_COSMOS_CONTAINER = "published-blogs";
export const DEFAULT_BLOB_CONTAINER = "published";

/** The contract's timestamp form, YYYY-MM-DDTHH:MM:SSZ (fixed width: string order is time order). */
export function formatUtcTimestamp(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/u, "Z");
}
