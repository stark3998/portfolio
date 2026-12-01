/**
 * Turns published-blogs documents into the posts the pages render.
 *
 * - v2 documents (schemaVersion 2) are validated against the contract schema, then checked for the
 *   reader-side invariants that matter to this site (id == slug, media listed in assets, variants
 *   of listed assets, toc equal to the headings). A document that violates the contract is never
 *   rendered. Its image variants become srcsets and its hero crops go to structured data
 *   (imageSets); what is only worth fixing there (a crop too small for Google) is a warning.
 * - Legacy v1 documents (no schemaVersion) count as published until the Blog Writer migration
 *   (Phase 9) rewrites them; they are read with a v1 fallback.
 * - Nothing future-dated or non-published is rendered. Redirect stubs become redirects only when
 *   their target is a rendered post; unpublished tombstones render nothing.
 *
 * `processDocument` handles one document, so the site loader (blog-sync.ts) can process only the
 * documents that changed and keep every other post when one document is broken;
 * `processDocuments` runs the same rules over a whole set.
 *
 * Runs in Node directly (node:test) as well as in Next.js, so imports carry explicit extensions.
 */
import { validateV2Document } from "./blog-contract.ts";
import type {
  BlogPost,
  BlogRedirect,
  Citation,
  Correction,
  HeroCrop,
  HeroCropRatio,
  HeroImage,
  ImageVariant,
  OgImage,
  Seo,
  Series,
  TocEntry,
} from "./blog-types.ts";
import { formatUtcTimestamp, HERO_CROPS } from "./blog-types.ts";
import { renderArticleHtml } from "./sanitize.ts";

export interface AssetRef {
  slug: string;
  /** /blog-media/<slug>/<file>: where pages reference it and where the site serves it. */
  path: string;
  /** <slug>/<file> in the private Blob container. */
  blob: string;
  sha256: string;
  /** Pixel size, when the document lists it (it always does for variants and crops). */
  width?: number;
  height?: number;
  /**
   * The asset of the same post this file is a narrower rendition of (a srcset candidate) or, with
   * `crop`, an aspect-ratio crop of (the hero image's, for structured data).
   */
  variantOf?: string;
  crop?: HeroCropRatio;
  /** The document's ogImage: must be a 1200x630 PNG. */
  isOgImage: boolean;
}

/** An entry of a document's assets[] (the schema has validated it). */
export type DocumentAsset = Omit<AssetRef, "slug" | "isOgImage">;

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
  /**
   * When the content last changed substantively (publishedAt until then). Blog Writer leaves it as it
   * is for minor edits: added credits or links, typo fixes. Optional: documents written before the
   * contract had it fall back to the dated corrections (contentModified).
   */
  contentModifiedAt?: string;
  tags?: string[];
  pillar?: string;
  format?: string;
  series?: Series;
  heroImage?: HeroImage;
  ogImage?: OgImage;
  assets?: DocumentAsset[];
  readingTimeMinutes?: number;
  wordCount?: number;
  toc?: TocEntry[];
  citations?: Citation[];
  corrections?: Correction[];
  canonicalUrl?: string;
  seo?: Seo;
}

/** The outcome of one renderable document. */
export interface ProcessedDocument {
  /** v2 or legacy: rendered (`post` is set); skipped: not rendered yet or any more; invalid: see `errors`. */
  outcome: "v2" | "legacy" | "skipped" | "invalid";
  post?: BlogPost;
  /** The post's assets (rendered v2 posts only). */
  assets: AssetRef[];
  /** Contract violations: the document is not rendered. */
  errors: string[];
  /** What Blog Writer should fix in a document that still renders (logged as warnings). */
  warnings: string[];
  /** Why the document is not rendered, and clean-ups applied to legacy documents. */
  notices: string[];
}

export interface ProcessedDocuments {
  /** Renderable posts, newest first. */
  posts: BlogPost[];
  /** Redirect stubs whose target is one of `posts`. */
  redirects: BlogRedirect[];
  /** Every asset of every rendered v2 post. */
  assets: AssetRef[];
  /** Contract violations (the documents concerned are not rendered). */
  errors: string[];
  /** What Blog Writer should fix in documents that still render. */
  warnings: string[];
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
/** Blog Writer's placeholder for a diagram without a description (DEFAULT_DIAGRAM_ALT). */
export const GENERIC_DIAGRAM_ALT = /<img\b[^>]*\balt="Diagram"/u;
/**
 * Google's floor for article images (Article structured data): 50,000 pixels, width times height.
 * Blog Writer's crops are far above it: 1536x864, 1365x1024 and 1024x1024 (the 1x1 is never wider
 * than the master's 1024 px height: Blog Writer never upscales).
 */
export const MIN_CROP_PIXELS = 50_000;
/** Google Discover asks for images at least 1200 px wide, in 16:9: the 16x9 crop's width. */
export const MIN_WIDE_CROP_WIDTH = 1200;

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

/**
 * When a post's content last changed substantively, as far as the document can tell: its
 * contentModifiedAt, which Blog Writer leaves alone for minor edits (added credits or links, typo
 * fixes), so a dated note about such an edit moves nothing either; for a document without it, the
 * newest of publishedAt and its dated corrections. Never the document's updatedAt, which moves on
 * every write (a re-render, a redirect, a pillar fix): a bulk write would stamp every post
 * "Updated" and move every lastmod with no change a reader could see. The one source of the dates
 * readers and search engines see: "Updated", dateModified, article:modified_time, the sitemap's
 * lastmod and the feeds.
 */
export function contentModified(doc: {
  publishedAt: string;
  contentModifiedAt?: string;
  corrections?: readonly { date: string }[];
}): string {
  if (doc.contentModifiedAt && doc.contentModifiedAt >= doc.publishedAt) return doc.contentModifiedAt;
  let latest = doc.publishedAt;
  for (const correction of doc.corrections ?? []) {
    const stamp = `${correction.date}T00:00:00Z`;
    if (stamp > latest) latest = stamp;
  }
  return latest;
}

/**
 * A post's responsive images, from its assets: each full-size master with its width variants
 * (assets with variantOf and no crop), narrowest first, the master included; and the crops of its
 * hero image (assets with a crop of heroImage.url) in HERO_CROPS order. The master's own width is
 * its asset entry's, else the hero image's or the width attribute of its <img> in the body.
 * Nothing here stops a post from rendering: what Blog Writer should fix is a warning.
 */
export function imageSets(
  doc: { heroImage?: HeroImage },
  assets: readonly DocumentAsset[],
  imageWidths: ReadonlyMap<string, number>,
  warnings: string[],
  where: string
): { imageVariants: Map<string, ImageVariant[]>; heroCrops: HeroCrop[] } {
  const widths = new Map(assets.flatMap((asset) => (asset.width === undefined ? [] : [[asset.path, asset.width] as const])));
  const renditions = new Map<string, ImageVariant[]>();
  const heroCrops: HeroCrop[] = [];
  for (const asset of assets) {
    // The schema requires width and height with variantOf.
    if (asset.variantOf === undefined || asset.width === undefined || asset.height === undefined) continue;
    if (asset.crop === undefined) {
      renditions.set(asset.variantOf, [...(renditions.get(asset.variantOf) ?? []), { url: asset.path, width: asset.width }]);
    } else if (asset.variantOf === doc.heroImage?.url) {
      heroCrops.push({ crop: asset.crop, url: asset.path, width: asset.width, height: asset.height });
      // Listed all the same: a warning says what Blog Writer should fix, not that the crop is left out.
      if (asset.width * asset.height < MIN_CROP_PIXELS) {
        warnings.push(
          `${where}: the ${asset.crop} hero crop ${JSON.stringify(asset.path)} is ${asset.width}x${asset.height}, under the ${MIN_CROP_PIXELS} pixels Google asks of article images`
        );
      } else if (asset.crop === "16x9" && asset.width < MIN_WIDE_CROP_WIDTH) {
        warnings.push(
          `${where}: the 16x9 hero crop ${JSON.stringify(asset.path)} is ${asset.width} px wide; Google Discover asks for at least ${MIN_WIDE_CROP_WIDTH} px`
        );
      }
    } else {
      warnings.push(`${where}: crop ${JSON.stringify(asset.path)} is not a crop of heroImage.url; it is not used`);
    }
  }
  heroCrops.sort((a, b) => HERO_CROPS.indexOf(a.crop) - HERO_CROPS.indexOf(b.crop));

  const imageVariants = new Map<string, ImageVariant[]>();
  for (const [master, variants] of renditions) {
    const width = widths.get(master) ?? (doc.heroImage?.url === master ? doc.heroImage.width : imageWidths.get(master));
    if (width === undefined) {
      warnings.push(`${where}: the width of ${JSON.stringify(master)} is not known (assets[].width), so its variants are not used`);
      continue;
    }
    // Narrowest first; of two files the same width, the master (it is the src as well).
    const candidates = [{ url: master, width }, ...variants].sort((a, b) => a.width - b.width);
    imageVariants.set(
      master,
      candidates.filter((candidate, index) => index === 0 || candidate.width !== candidates[index - 1].width)
    );
  }
  return { imageVariants, heroCrops };
}

function v2Post(doc: V2Document, now: Date, out: ProcessedDocument): void {
  const slug = doc.slug;
  const where = `document ${JSON.stringify(slug)}`;
  if (doc.id !== slug) {
    out.errors.push(`${where}: id ${JSON.stringify(doc.id)} must equal slug`);
    return;
  }
  if (doc.status !== "published") {
    out.notices.push(`${where}: status ${doc.status} is not rendered`);
    out.outcome = "skipped";
    return;
  }
  // The schema requires these on published documents.
  const publishedAt = doc.publishedAt as string;
  if (Date.parse(publishedAt) > now.getTime()) {
    out.notices.push(`${where}: publishedAt ${publishedAt} is in the future; not rendered yet`);
    out.outcome = "skipped";
    return;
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
  for (const asset of assets) {
    // A variant or crop names another file of the same post: one this document lists.
    if (asset.variantOf !== undefined && (asset.variantOf === asset.path || !assetPaths.has(asset.variantOf))) {
      out.errors.push(
        `${where}: asset ${JSON.stringify(asset.path)} has variantOf ${JSON.stringify(asset.variantOf)}, which is not another of its assets`
      );
    }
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
  // A diagram whose Mermaid source has no accTitle/accDescr gets Blog Writer's placeholder alt text:
  // screen readers hear only "Diagram". It renders, but the log says which post needs it.
  const genericDiagrams = rendered.html.match(new RegExp(GENERIC_DIAGRAM_ALT.source, "gu"))?.length ?? 0;
  if (genericDiagrams > 0) {
    out.notices.push(
      `${where}: ${genericDiagrams} image(s) with the placeholder alt text "Diagram"; describe them (Mermaid accTitle and accDescr) in Blog Writer`
    );
  }
  for (const reference of rendered.mediaReferences) {
    if (!assetPaths.has(reference)) {
      out.errors.push(`${where}: htmlContent references ${JSON.stringify(reference)}, which is not in assets`);
    }
  }
  const toc = doc.toc ?? [];
  if (!sameHeadings(toc, rendered.headings)) {
    out.errors.push(`${where}: toc does not list the h2/h3 headings of the sanitized htmlContent`);
  }
  if (out.errors.length > errorsBefore) return;

  const { imageVariants, heroCrops } = imageSets(doc, doc.assets ?? [], rendered.imageWidths, out.warnings, where);
  out.assets.push(...assets);
  out.outcome = "v2";
  out.post = {
    id: doc.id,
    slug,
    title: doc.title as string,
    excerpt: doc.excerpt as string,
    publishedAt,
    // Dates readers and search engines see (Updated, dateModified, lastmod): content changes only.
    updatedAt: contentModified({ ...doc, publishedAt }),
    // The marker Blog Writer polls for: the write it just made, exactly as stored.
    documentUpdatedAt: doc.updatedAt,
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
    imageVariants: imageVariants.size > 0 ? imageVariants : undefined,
    heroCrops: heroCrops.length > 0 ? heroCrops : undefined,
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

function legacyPost(doc: Record<string, unknown>, now: Date, out: ProcessedDocument): void {
  const where = `legacy document ${label(doc)}`;
  const slug = doc.slug;
  if (typeof slug !== "string" || slug.length > LEGACY_SLUG_MAX || !LEGACY_SLUG.test(slug)) {
    out.errors.push(`${where}: slug must be lowercase letters, digits, '-' or '_' (at most ${LEGACY_SLUG_MAX})`);
    return;
  }
  if (doc.id !== slug) {
    out.errors.push(`${where}: id must equal slug`);
    return;
  }
  if (doc.status !== undefined && doc.status !== "published") {
    out.notices.push(`${where}: status ${JSON.stringify(doc.status)} is not rendered`);
    out.outcome = "skipped";
    return;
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
    return;
  }
  if (Date.parse(publishedAt) > now.getTime()) {
    out.notices.push(`${where}: publishedAt ${publishedAt} is in the future; not rendered yet`);
    out.outcome = "skipped";
    return;
  }

  const rendered = renderArticleHtml(html, { legacy: true });
  for (const note of rendered.notes) out.notices.push(`${where}: ${note}`);
  const tags = Array.isArray(doc.tags)
    ? [...new Set(doc.tags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim()))].filter(Boolean)
    : [];
  const sourceUrl =
    typeof doc.sourceUrl === "string" && /^https?:\/\/\S+$/u.test(doc.sourceUrl.trim()) ? doc.sourceUrl.trim() : undefined;
  const category = typeof doc.category === "string" && doc.category.trim() ? doc.category.trim() : undefined;

  out.outcome = "legacy";
  out.post = {
    id: slug,
    slug,
    title,
    excerpt: typeof doc.excerpt === "string" ? doc.excerpt.replace(/\s+/gu, " ").trim() : "",
    publishedAt,
    // A v1 document records no content change (no contentModifiedAt, no corrections), and its
    // updatedAt is only its last write: the content date is its publication.
    updatedAt: contentModified({ publishedAt }),
    documentUpdatedAt: typeof doc.updatedAt === "string" ? doc.updatedAt : undefined,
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

/** Newest first; equal timestamps by slug, so the order never depends on the query. */
export function compareNewestFirst(a: BlogPost, b: BlogPost): number {
  if (a.publishedAt !== b.publishedAt) return a.publishedAt < b.publishedAt ? 1 : -1;
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

/**
 * One document returned by the renderable query (published v2 or legacy, publishedAt <= now):
 * validated, sanitized and mapped onto a post, or the reasons it is not rendered.
 */
export function processDocument(doc: unknown, now: Date): ProcessedDocument {
  const out: ProcessedDocument = { outcome: "invalid", assets: [], errors: [], warnings: [], notices: [] };
  if (!isRecord(doc)) {
    out.errors.push("a returned document is not a JSON object");
    return out;
  }
  if (doc.schemaVersion === undefined) {
    legacyPost(doc, now, out);
    return out;
  }
  const problems = validateV2Document(doc);
  if (problems.length > 0) {
    out.errors.push(...problems.map((problem) => `document ${label(doc)}: ${problem}`));
    return out;
  }
  v2Post(doc as unknown as V2Document, now, out);
  return out;
}

/** Validates the documents returned by the redirect query (status = redirect). */
export function validateRedirectStubs(redirectStubs: unknown[]): { stubs: BlogRedirect[]; errors: string[] } {
  const stubs: BlogRedirect[] = [];
  const errors: string[] = [];
  for (const doc of redirectStubs) {
    const problems = validateV2Document(doc);
    if (problems.length > 0) {
      errors.push(...problems.map((problem) => `redirect stub ${label(doc)}: ${problem}`));
      continue;
    }
    const stub = doc as unknown as V2Document;
    if (stub.status !== "redirect" || !stub.redirectTo) {
      errors.push(`document ${label(doc)}: returned by the redirect query without status redirect`);
    } else if (stub.id !== stub.slug || stub.redirectTo === stub.slug) {
      errors.push(`redirect stub ${label(doc)}: id must equal slug and redirectTo must name another document`);
    } else {
      stubs.push({ slug: stub.slug, redirectTo: stub.redirectTo, updatedAt: stub.updatedAt });
    }
  }
  return { stubs, errors };
}

/** Keeps the stubs whose target is a rendered post (the contract: any other target is a 404). */
export function resolveRedirects(
  stubs: BlogRedirect[],
  postSlugs: ReadonlySet<string>
): { redirects: BlogRedirect[]; notices: string[]; skipped: number } {
  const redirects: BlogRedirect[] = [];
  const notices: string[] = [];
  for (const stub of stubs) {
    if (postSlugs.has(stub.redirectTo)) {
      redirects.push(stub);
    } else {
      notices.push(
        `redirect ${JSON.stringify(stub.slug)} -> ${JSON.stringify(stub.redirectTo)}: target is not a rendered post; no page (404)`
      );
    }
  }
  redirects.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  return { redirects, notices, skipped: stubs.length - redirects.length };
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
    warnings: [],
    notices: [],
    counts: { v2: 0, legacy: 0, redirects: 0, skipped: 0 },
  };

  for (const doc of renderable) {
    const result = processDocument(doc, now);
    out.errors.push(...result.errors);
    out.warnings.push(...result.warnings);
    out.notices.push(...result.notices);
    if (result.post && (result.outcome === "v2" || result.outcome === "legacy")) {
      out.posts.push(result.post);
      out.assets.push(...result.assets);
      out.counts[result.outcome] += 1;
    } else if (result.outcome === "skipped") {
      out.counts.skipped += 1;
    }
  }

  const { stubs, errors } = validateRedirectStubs(redirectStubs);
  out.errors.push(...errors);

  const seen = new Set<string>();
  for (const slug of [...out.posts.map((post) => post.slug), ...stubs.map((stub) => stub.slug)]) {
    if (seen.has(slug)) out.errors.push(`slug ${JSON.stringify(slug)} is used by more than one document`);
    seen.add(slug);
  }

  const resolved = resolveRedirects(stubs, new Set(out.posts.map((post) => post.slug)));
  out.redirects = resolved.redirects;
  out.notices.push(...resolved.notices);
  out.counts.redirects = resolved.redirects.length;
  out.counts.skipped += resolved.skipped;

  out.posts.sort(compareNewestFirst);
  return out;
}
