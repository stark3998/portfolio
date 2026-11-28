/**
 * Blog data for the pages and route handlers, read from Cosmos DB at request time.
 *
 * One cache per Node.js process (src/lib/refreshing-cache.ts) in front of the loader
 * (src/lib/blog-sync.ts), which validates every document against the published-blogs contract
 * and sanitizes its HTML:
 *
 * - data is fresh for 60 s; the next request then reloads, reading only documents that changed;
 * - one load at a time, shared by concurrent requests;
 * - a failed load keeps the last good data (logged, retried after 15 s); with no good data yet the
 *   error reaches the page (HTTP 500), never an empty blog;
 * - invalidateBlogData() (POST /_bw/revalidate, after a publish) makes the next request reload;
 * - BLOG_MAX_POSTS caps the lists, not the site: a published post beyond the newest ones (the
 *   archive) is read, validated and sanitized when someone asks for its page or media, and the
 *   last ARCHIVE_CACHE_SIZE of those stay in memory.
 *
 * Never used while `next build` prerenders: every route that reads the blog renders on request.
 */
import { openBlogBackend, readArchivedPost, readBlogConfig, loadBlogData } from "./blog-sync.ts";
import type { ArchivedEntry, ArchivedPost, BlogBackend, BlogConfig, BlogData, Logger } from "./blog-sync.ts";
import type { BlobReader } from "./blog-assets.ts";
import type { AssetRef } from "./blog-normalize.ts";
import type { BlogPost, BlogPostMeta, BlogRedirect } from "./blog-types.ts";
import { processSingleton } from "./process-singleton.ts";
import { RefreshingCache } from "./refreshing-cache.ts";

export type { BlogPost, BlogPostMeta, BlogRedirect } from "./blog-types.ts";
export type { BlogData } from "./blog-sync.ts";

export const BLOG_CACHE_TTL_MS = 60_000;
const RETRY_AFTER_FAILURE_MS = 15_000;
/** Archived posts kept processed in memory, most recently used first (the container has 0.5 GiB). */
const ARCHIVE_CACHE_SIZE = 32;

const log: Logger = {
  info: (message) => console.log(`[blog] ${message}`),
  warn: (message) => console.warn(`[blog] WARNING: ${message}`),
  error: (message) => console.error(`[blog] ERROR: ${message}`),
};

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

interface BlogRuntime {
  config: BlogConfig;
  backend: BlogBackend;
}

/** The configuration and clients, created on first use (a configuration error is not cached). */
function runtime(): BlogRuntime {
  return processSingleton("blog-runtime", () => {
    const config = readBlogConfig(process.env);
    const backend = openBlogBackend(config);
    log.info(
      config.source === "fixtures"
        ? `BLOG_SOURCE=fixtures: serving the committed fixtures in ${config.fixturesDir} (never deploy this)`
        : `reading ${backend.documents.description} at ${config.cosmos.endpoint} with Entra ID, media from ${backend.media.description}`
    );
    return { config, backend };
  });
}

async function load(previous: BlogData | undefined): Promise<BlogData> {
  const { config, backend } = runtime();
  const started = Date.now();
  const result = await loadBlogData({
    source: backend.documents,
    sourceName: backend.sourceName,
    container: backend.container,
    maxPosts: config.maxPosts,
    allowPostDrop: config.allowPostDrop,
    now: new Date(),
    previous,
    log,
  });
  if (result.changed) {
    const { counts } = result.data;
    log.info(
      `${result.data.posts.length} post(s) (${counts.v2} v2, ${counts.legacy} legacy` +
        (counts.kept > 0 ? `, ${counts.kept} kept at their last good version` : "") +
        `), ${counts.redirects} redirect(s), ${counts.unpublished} unpublished, ${result.data.assets.size} media file(s); ` +
        `${result.read} document(s) read from ${backend.container} in ${Date.now() - started} ms`
    );
  }
  return result.data;
}

function cache(): RefreshingCache<BlogData> {
  return processSingleton(
    "blog-cache",
    () =>
      new RefreshingCache<BlogData>({
        load,
        ttlMs: BLOG_CACHE_TTL_MS,
        retryAfterFailureMs: RETRY_AFTER_FAILURE_MS,
        onError: (error, fallback) =>
          log.error(`loading the blog failed: ${describe(error)}${fallback ? " (serving the last good data)" : ""}`),
      })
  );
}

/** Rendering the blog during `next build` would bake request-time data into the image. */
function assertNotPrerendering(): void {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    throw new Error(
      "Blog data was requested while `next build` prerendered a page. Every route that reads the blog " +
        'must render on request (export const dynamic = "force-dynamic").'
    );
  }
}

export async function getBlogData(): Promise<BlogData> {
  assertNotPrerendering();
  return cache().get();
}

/** Makes the next request reload the blog (POST /_bw/revalidate). */
export function invalidateBlogData(): void {
  cache().invalidate();
}

/** Starts the reload in the background, so the request that follows a publish finds it under way. */
export function refreshBlogData(): void {
  getBlogData().catch(() => {});
}

/** Renderable posts (published, publishedAt passed), newest first. */
export async function getAllPosts(): Promise<BlogPostMeta[]> {
  return (await getBlogData()).posts;
}

/** Archived posts read so far, by slug, with the version they were read for (least recently used first). */
function archiveCache(): Map<string, { version: string; value: Promise<ArchivedPost | null> }> {
  return processSingleton("blog-archive-cache", () => new Map());
}

/** A post of the archive, read once per version and shared by concurrent requests. */
async function archivedPost(data: BlogData, slug: string): Promise<ArchivedPost | null> {
  const entry = data.archive.get(slug);
  if (!entry) return null;
  const cache = archiveCache();
  const hit = cache.get(slug);
  if (hit && hit.version === entry.version) {
    cache.delete(slug);
    cache.set(slug, hit);
    return hit.value;
  }
  const value = readArchivedPost(runtime().backend.documents, entry, new Date(), log);
  // A failed read is not kept: the next request tries again.
  value.catch(() => {
    if (cache.get(slug)?.value === value) cache.delete(slug);
  });
  cache.set(slug, { version: entry.version, value });
  while (cache.size > ARCHIVE_CACHE_SIZE) cache.delete(cache.keys().next().value as string);
  return value;
}

/** A rendered post: one of the listed posts, or one from the archive, read on demand. */
export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const data = await getBlogData();
  return data.postsBySlug.get(slug) ?? (await archivedPost(data, slug))?.post ?? null;
}

/** The published posts beyond the listed ones (the sitemap lists them too). */
export async function getArchivedPosts(): Promise<ArchivedEntry[]> {
  return [...(await getBlogData()).archive.values()];
}

/** Redirect stubs whose target is a rendered post, listed or archived (renamed slugs). */
export async function getRedirects(): Promise<BlogRedirect[]> {
  return (await getBlogData()).redirects;
}

export async function getRedirect(slug: string): Promise<BlogRedirect | null> {
  return (await getBlogData()).redirectsBySlug.get(slug) ?? null;
}

/** Whether /blog/<slug> is a post taken down (its document is a tombstone): it answers 410 Gone. */
export async function isUnpublished(slug: string): Promise<boolean> {
  return (await getBlogData()).unpublished.has(slug);
}

/** The asset of a rendered post served at this site path (/blog-media/<slug>/<file>), if any. */
export async function getMediaAsset(sitePath: string): Promise<AssetRef | null> {
  const data = await getBlogData();
  const asset = data.assets.get(sitePath);
  if (asset) return asset;
  // An archived post's media: the slug is the path's first segment.
  const slug = /^\/blog-media\/([^/]+)\/[^/]+$/u.exec(sitePath)?.[1];
  if (!slug || !data.archive.has(slug)) return null;
  return (await archivedPost(data, slug))?.assets.find((item) => item.path === sitePath) ?? null;
}

/** Reads post media: the private Blob container (or the fixture blobs). */
export function getMediaReader(): BlobReader {
  return runtime().backend.media;
}
