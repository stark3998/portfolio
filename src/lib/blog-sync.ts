/**
 * Loads the blog the site renders, at request time (src/lib/blog.ts caches the result):
 *
 * 1. read the configuration, failing loudly when it is missing (never an empty blog);
 * 2. list the renderable documents (published v2 and legacy v1 whose publishedAt has passed),
 *    newest first, at most BLOG_MAX_POSTS, with their versions: from Cosmos DB with Entra ID or,
 *    with BLOG_SOURCE=fixtures, from the committed fixtures in test/fixtures/blog;
 * 3. read and process only the documents whose version changed since the previous load: validate
 *    them against the contract and sanitize them (blog-normalize.ts). A document that violates the
 *    contract is never rendered; when an earlier version of it rendered, that version stays (as the
 *    last good build did when the site was static);
 * 4. resolve redirect stubs, note the tombstones (retired posts answer 410 Gone) and enforce the
 *    post-count floor.
 *
 * Runs in Node directly (node:test) as well as in Next.js, so imports carry explicit extensions.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { azureBlobReader, directoryBlobReader, readBlobSettings } from "./blog-assets.ts";
import type { BlobReader, BlobSettings } from "./blog-assets.ts";
import { compareNewestFirst, contentModified, processDocument, resolveRedirects, validateRedirectStubs } from "./blog-normalize.ts";
import type { AssetRef, ProcessedDocument } from "./blog-normalize.ts";
import { formatUtcTimestamp } from "./blog-types.ts";
import type { BlogPost, BlogRedirect, BlogSource, DocumentSource, DocumentVersion } from "./blog-types.ts";
import { cosmosDocumentSource, getCredential, readCosmosSettings, versionDetails } from "./cosmos.ts";
import type { CosmosSettings, Environment } from "./cosmos.ts";
import { isContractSlug } from "./revalidate.ts";

export class BlogDataError extends Error {
  name = "BlogDataError";
}

/** BLOG_SOURCE=fixtures reads BLOG_FIXTURES_DIR, by default this directory (relative to the working directory). */
export const DEFAULT_FIXTURES_DIR = "test/fixtures/blog";

export type BlogConfig =
  | { source: "fixtures"; fixturesDir: string; maxPosts: number; allowPostDrop: boolean }
  | { source: "cosmos"; cosmos: CosmosSettings; blob: BlobSettings; maxPosts: number; allowPostDrop: boolean };

/**
 * How many posts the lists, hubs and feeds hold, newest first: BLOG_MAX_POSTS (default 50, 0 = all).
 * A list cap only: every published post still renders at /blog/<slug> and is in the sitemap.
 */
export const DEFAULT_MAX_POSTS = 50;

export function readMaxPosts(env: Environment): number {
  const raw = (env.BLOG_MAX_POSTS ?? "").trim();
  if (raw === "") return DEFAULT_MAX_POSTS;
  if (!/^\d+$/u.test(raw)) throw new BlogDataError(`BLOG_MAX_POSTS must be a whole number (0 = all posts), not ${JSON.stringify(raw)}`);
  return Number.parseInt(raw, 10);
}

/**
 * Reads BLOG_SOURCE, BLOG_MAX_POSTS, ALLOW_POST_DROP, COSMOS_*, BLOB_* (and BLOG_FIXTURES_DIR);
 * throws listing everything missing.
 */
export function readBlogConfig(env: Environment, cwd: string = process.cwd()): BlogConfig {
  const source = (env.BLOG_SOURCE ?? "").trim().toLowerCase() || "cosmos";
  const allowPostDrop = /^(?:1|true|yes)$/iu.test((env.ALLOW_POST_DROP ?? "").trim());
  const maxPosts = readMaxPosts(env);
  if (source === "fixtures") {
    const fixturesDir = path.resolve(cwd, env.BLOG_FIXTURES_DIR?.trim() || DEFAULT_FIXTURES_DIR);
    return { source, fixturesDir, maxPosts, allowPostDrop };
  }
  if (source !== "cosmos") {
    throw new BlogDataError(`BLOG_SOURCE must be "cosmos" (the default) or "fixtures", not ${JSON.stringify(env.BLOG_SOURCE)}`);
  }
  const cosmos = readCosmosSettings(env);
  const blob = readBlobSettings(env);
  if (!cosmos.settings || !blob.settings) {
    throw new BlogDataError(
      [
        "Blog configuration is missing or invalid, so blog pages fail instead of showing an empty blog:",
        ...[...cosmos.problems, ...blob.problems].map((problem) => `  - ${problem}`),
        "Set these variables (README.md, section Environment variables), or run offline from the",
        "committed fixtures with BLOG_SOURCE=fixtures.",
      ].join("\n")
    );
  }
  return { source, cosmos: cosmos.settings, blob: blob.settings, maxPosts, allowPostDrop };
}

function publishedAtOf(doc: unknown): string {
  const value = typeof doc === "object" && doc !== null ? (doc as Record<string, unknown>).publishedAt : undefined;
  return typeof value === "string" ? value : "";
}

/** Documents sorted by publishedAt, newest first (ISO-8601 UTC strings compare as text). */
export function newestFirst<T>(documents: readonly T[]): T[] {
  return [...documents].sort((a, b) => publishedAtOf(b).localeCompare(publishedAtOf(a)));
}

function fields(doc: unknown): Record<string, unknown> {
  return typeof doc === "object" && doc !== null && !Array.isArray(doc) ? (doc as Record<string, unknown>) : {};
}

function idOf(doc: unknown): string | undefined {
  const id = fields(doc).id;
  return typeof id === "string" ? id : undefined;
}

function contentVersion(doc: unknown): string {
  return createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0, 32);
}

/** A document's version: its Cosmos DB _etag, or a content hash (fixtures). */
function versionOf(doc: unknown): string {
  const etag = fields(doc)._etag;
  return typeof etag === "string" ? etag : contentVersion(doc);
}

function readFixtureFile(dir: string): unknown[] {
  const file = path.join(dir, "documents.json");
  const documents: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(documents)) throw new BlogDataError(`${file} must hold an array of documents`);
  return documents;
}

/** Fixture documents, filtered exactly like the Cosmos DB queries in cosmos.ts. */
export function readFixtureDocuments(dir: string, now: Date): { renderable: unknown[]; redirects: unknown[]; unpublished: unknown[] } {
  const documents = readFixtureFile(dir);
  const stamp = formatUtcTimestamp(now);
  return {
    renderable: documents.filter((doc) => {
      const { status, schemaVersion, publishedAt } = fields(doc);
      return (status === "published" || schemaVersion === undefined) && typeof publishedAt === "string" && publishedAt <= stamp;
    }),
    redirects: documents.filter((doc) => fields(doc).status === "redirect"),
    unpublished: documents.filter((doc) => fields(doc).status === "unpublished"),
  };
}

/** The committed fixtures as a document source (read again on every load, so edits show up). */
export function fixtureDocumentSource(dir: string): DocumentSource {
  return {
    description: `fixtures in ${dir}`,
    async listRenderable(now: Date, maxPosts: number): Promise<DocumentVersion[]> {
      const newest = newestFirst(readFixtureDocuments(dir, now).renderable);
      return (maxPosts > 0 ? newest.slice(0, maxPosts) : newest).flatMap((doc) => {
        const id = idOf(doc);
        return id === undefined ? [] : [{ id, version: versionOf(doc), ...versionDetails(fields(doc)) }];
      });
    },
    async readDocuments(ids: string[]): Promise<unknown[]> {
      const wanted = new Set(ids);
      return readFixtureFile(dir).filter((doc) => wanted.has(idOf(doc) ?? ""));
    },
    async readRedirects(): Promise<unknown[]> {
      return readFixtureDocuments(dir, new Date()).redirects;
    },
    async listUnpublished(): Promise<string[]> {
      return readFixtureDocuments(dir, new Date()).unpublished.flatMap((doc) => idOf(doc) ?? []);
    },
  };
}

/* ---------------------------------------------------------------------------------------------- */
/* Post-count floor                                                                               */
/* ---------------------------------------------------------------------------------------------- */

export interface PostCountCheck {
  ok: boolean;
  previous: number;
  current: number;
  /** Fewest posts that pass: max(1, 50% of previous), rounded up. */
  minimum: number;
  /** Slugs of the previous load that are missing now. */
  missing: string[];
}

/**
 * A load that returns fewer than max(1, 50%) of the posts of the previous good load fails, so a
 * wrong account, an emptied container or a broken query never wipes the blog: the site keeps the
 * last good data. A fresh process has no previous load and only needs one post.
 */
export function checkPostCount(previous: { count: number; slugs: string[] } | undefined, currentSlugs: string[]): PostCountCheck {
  const previousCount = previous?.count ?? 0;
  const minimum = Math.ceil(Math.max(1, previousCount * 0.5));
  const current = new Set(currentSlugs);
  return {
    ok: current.size >= minimum,
    previous: previousCount,
    current: current.size,
    minimum,
    missing: (previous?.slugs ?? []).filter((slug) => !current.has(slug)),
  };
}

export function describePostCountFailure(container: string, check: PostCountCheck): string {
  const shown = check.missing.slice(0, 15).join(", ");
  const more = check.missing.length > 15 ? ` and ${check.missing.length - 15} more` : "";
  return [
    `Post count dropped sharply: ${container} returned ${check.current} post(s)` +
      (check.previous > 0 ? `, the last good load had ${check.previous}` : "") +
      `; a load needs at least ${check.minimum}.`,
    check.missing.length > 0 ? `Missing since the last good load: ${shown}${more}.` : "",
    "The site keeps serving the last good data. If the drop is intended, set ALLOW_POST_DROP=1 on the " +
      "portfolio container, or restart it (a fresh process only needs one post).",
  ]
    .filter(Boolean)
    .join(" ");
}

/* ---------------------------------------------------------------------------------------------- */
/* Loading                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

/** A processed document and the version it was processed at. */
export interface LoadedDocument {
  version: string;
  result: ProcessedDocument;
}

export interface BlogCounts {
  v2: number;
  legacy: number;
  /** Invalid documents whose last good version is still rendered. */
  kept: number;
  /** Invalid documents that render nothing. */
  invalid: number;
  /** Not rendered: future-dated, unpublished, redirect target missing. */
  skipped: number;
  redirects: number;
  /** Tombstones: retired posts, which answer 410 Gone. */
  unpublished: number;
}

/** A published post beyond the listed ones: not processed until someone asks for it (blog.ts). */
export interface ArchivedEntry {
  /** The document id, which is the post's slug. */
  id: string;
  version: string;
  /** The content date (contentModified), when the version list gave publishedAt. */
  contentDate?: string;
  /** A canonical URL elsewhere, when the document names one. */
  canonicalUrl?: string;
}

/** A post beyond the listed ones, read, validated and sanitized on demand. */
export interface ArchivedPost {
  version: string;
  post: BlogPost;
  assets: AssetRef[];
}

export interface BlogData {
  source: BlogSource;
  /** Cosmos DB container the posts came from, or "fixtures". */
  container: string;
  /** When this data was loaded (UTC). */
  loadedAt: string;
  /** Rendered posts, newest first. */
  posts: BlogPost[];
  postsBySlug: ReadonlyMap<string, BlogPost>;
  /** Redirect stubs whose target is one of `posts`. */
  redirects: BlogRedirect[];
  redirectsBySlug: ReadonlyMap<string, BlogRedirect>;
  /**
   * The slugs of the posts taken down (tombstones, status unpublished): /blog/<slug> answers 410 Gone
   * (src/proxy.ts). A slug that renders or redirects is never one of them.
   */
  unpublished: ReadonlySet<string>;
  /** Every asset of every rendered post, by site path (/blog-media/<slug>/<file>). */
  assets: ReadonlyMap<string, AssetRef>;
  /** Published posts beyond the newest maxPosts, by slug: they render on demand. */
  archive: ReadonlyMap<string, ArchivedEntry>;
  counts: BlogCounts;
  /** Processed documents by id; the next load reuses those whose version did not change. */
  documents: ReadonlyMap<string, LoadedDocument>;
  /** Problems with redirect stubs already logged (each is logged once, not on every load). */
  reported: ReadonlySet<string>;
}

export interface LoadOptions {
  source: DocumentSource;
  sourceName: BlogSource;
  container: string;
  maxPosts: number;
  allowPostDrop: boolean;
  now: Date;
  /** The last good data, if any: unchanged documents are reused from it. */
  previous?: BlogData;
  log: Logger;
}

export interface LoadResult {
  data: BlogData;
  /** Documents read and processed by this load (new or changed versions). */
  read: number;
  /** Whether anything differs from the previous data. */
  changed: boolean;
}

function reportProcessed(result: ProcessedDocument, log: Logger): void {
  for (const notice of result.notices) log.info(notice);
  for (const warning of result.warnings) log.warn(warning);
  for (const error of result.errors) log.error(`contract violation, not rendered: ${error}`);
}

/**
 * Loads the blog from `source`, reusing the unchanged documents of `previous`. Every renderable
 * document is listed (ids and versions only); the newest maxPosts are read and processed, and the
 * rest are kept as the archive, read one at a time when a page asks for one (readArchivedPost).
 */
export async function loadBlogData(options: LoadOptions): Promise<LoadResult> {
  const { source, now, previous, log } = options;
  const everything = await source.listRenderable(now, 0);
  const listed = options.maxPosts > 0 ? everything.slice(0, options.maxPosts) : everything;
  const known = previous?.documents ?? new Map<string, LoadedDocument>();
  const toRead = [...new Set(listed.filter((entry) => known.get(entry.id)?.version !== entry.version).map((entry) => entry.id))];
  const [fetched, redirectDocuments, unpublishedIds] = await Promise.all([
    toRead.length > 0 ? source.readDocuments(toRead) : Promise.resolve([]),
    source.readRedirects(),
    source.listUnpublished(),
  ]);
  const fetchedById = new Map<string, unknown>();
  for (const doc of fetched) {
    const id = idOf(doc);
    if (id !== undefined && !fetchedById.has(id)) fetchedById.set(id, doc);
  }

  const documents = new Map<string, LoadedDocument>();
  const posts: BlogPost[] = [];
  const postsBySlug = new Map<string, BlogPost>();
  const assets = new Map<string, AssetRef>();
  const counts: BlogCounts = { v2: 0, legacy: 0, kept: 0, invalid: 0, skipped: 0, redirects: 0, unpublished: 0 };
  const add = (post: BlogPost, postAssets: Iterable<AssetRef>): boolean => {
    if (postsBySlug.has(post.slug)) {
      log.error(`slug ${JSON.stringify(post.slug)} is used by more than one document; the newest one renders`);
      return false;
    }
    posts.push(post);
    postsBySlug.set(post.slug, post);
    for (const asset of postAssets) assets.set(asset.path, asset);
    return true;
  };

  for (const entry of listed) {
    if (documents.has(entry.id)) continue;
    let loaded = known.get(entry.id);
    let fresh = false;
    if (!loaded || loaded.version !== entry.version) {
      const doc = fetchedById.get(entry.id);
      if (doc === undefined) {
        log.info(`document ${JSON.stringify(entry.id)} changed while it was read; the next load reads it again`);
        continue;
      }
      loaded = { version: versionOf(doc), result: processDocument(doc, now) };
      fresh = true;
      reportProcessed(loaded.result, log);
    }
    const { result } = loaded;
    if (result.outcome === "skipped") {
      // Not kept: whether it renders can depend on the time (publishedAt), so it is processed again.
      counts.skipped += 1;
      continue;
    }
    documents.set(entry.id, loaded);
    if (result.post && (result.outcome === "v2" || result.outcome === "legacy")) {
      if (add(result.post, result.assets)) counts[result.outcome] += 1;
      continue;
    }
    // Invalid. A post keeps its last good version (v2 and legacy documents have id == slug).
    const last = previous?.postsBySlug.get(entry.id);
    if (last) {
      const lastAssets = [...(previous?.assets.values() ?? [])].filter((asset) => asset.slug === last.slug);
      if (add(last, lastAssets)) counts.kept += 1;
      if (fresh) log.warn(`keeping the last good version of ${JSON.stringify(last.slug)} until its document is fixed`);
    } else {
      counts.invalid += 1;
    }
  }
  posts.sort(compareNewestFirst);

  // The published posts beyond the list: their ids, versions and sitemap dates.
  const archive = new Map<string, ArchivedEntry>();
  for (const entry of everything.slice(listed.length)) {
    if (postsBySlug.has(entry.id) || archive.has(entry.id)) continue;
    archive.set(entry.id, {
      id: entry.id,
      version: entry.version,
      ...(entry.publishedAt
        ? {
            contentDate: contentModified({
              publishedAt: entry.publishedAt,
              contentModifiedAt: entry.contentModifiedAt,
              corrections: entry.corrections,
            }),
          }
        : {}),
      ...(entry.canonicalUrl ? { canonicalUrl: entry.canonicalUrl } : {}),
    });
  }

  // Redirect stubs: few and small, validated on every load; problems are logged once.
  const problems: string[] = [];
  const { stubs, errors } = validateRedirectStubs(redirectDocuments);
  problems.push(...errors.map((error) => `error: ${error}`));
  const stubSlugs = new Set<string>();
  const usable = stubs.filter((stub) => {
    if (postsBySlug.has(stub.slug) || archive.has(stub.slug) || stubSlugs.has(stub.slug)) {
      problems.push(`error: slug ${JSON.stringify(stub.slug)} is used by more than one document; the redirect is ignored`);
      return false;
    }
    stubSlugs.add(stub.slug);
    return true;
  });
  // A stub may point at a listed post or at one in the archive (it renders on demand).
  const resolved = resolveRedirects(usable, new Set([...postsBySlug.keys(), ...archive.keys()]));
  problems.push(...resolved.notices.map((notice) => `info: ${notice}`));
  counts.redirects = resolved.redirects.length;
  counts.skipped += resolved.skipped;

  // Tombstones: a retired post's address answers 410 Gone. An id is the slug; one that renders or
  // redirects (two documents for one slug, which the store does not allow) is not gone.
  const unpublished = new Set(
    unpublishedIds.filter((id) => isContractSlug(id) && !postsBySlug.has(id) && !archive.has(id) && !stubSlugs.has(id))
  );
  counts.unpublished = unpublished.size;

  const reported = new Set(problems);
  for (const problem of reported) {
    if (previous?.reported.has(problem)) continue;
    if (problem.startsWith("error: ")) log.error(problem.slice("error: ".length));
    else log.info(problem.slice("info: ".length));
  }

  const check = checkPostCount(
    previous ? { count: previous.posts.length, slugs: previous.posts.map((post) => post.slug) } : undefined,
    posts.map((post) => post.slug)
  );
  if (!check.ok) {
    const message = describePostCountFailure(options.container, check);
    if (!options.allowPostDrop) throw new BlogDataError(message);
    log.warn(`ALLOW_POST_DROP is set: accepting the drop. ${message}`);
  }

  const redirectsBySlug = new Map(resolved.redirects.map((redirect) => [redirect.slug, redirect]));
  const sameList = (a: readonly { slug: string }[], b: readonly { slug: string }[]): boolean =>
    a.length === b.length && a.every((item, index) => item === b[index] || item.slug === b[index].slug);
  const changed =
    !previous ||
    toRead.length > 0 ||
    !sameList(posts, previous.posts) ||
    JSON.stringify(resolved.redirects) !== JSON.stringify(previous.redirects) ||
    unpublished.size !== previous.unpublished.size ||
    [...unpublished].some((slug) => !previous.unpublished.has(slug));

  return {
    data: {
      source: options.sourceName,
      container: options.container,
      loadedAt: formatUtcTimestamp(now),
      posts,
      postsBySlug,
      redirects: resolved.redirects,
      redirectsBySlug,
      unpublished,
      assets,
      archive,
      counts,
      documents,
      reported,
    },
    read: toRead.length,
    changed,
  };
}

/**
 * One post of the archive, read, validated and sanitized like a listed one; null when the document
 * is gone or does not render (contract violation, unpublished meanwhile). Problems are logged.
 */
export async function readArchivedPost(
  source: DocumentSource,
  entry: ArchivedEntry,
  now: Date,
  log: Logger
): Promise<ArchivedPost | null> {
  const [doc] = await source.readDocuments([entry.id]);
  if (doc === undefined || idOf(doc) !== entry.id) return null;
  const result = processDocument(doc, now);
  reportProcessed(result, log);
  if (!result.post || (result.outcome !== "v2" && result.outcome !== "legacy")) return null;
  return { version: versionOf(doc), post: result.post, assets: result.assets };
}

/** Where the configured blog comes from: documents and media. */
export interface BlogBackend {
  sourceName: BlogSource;
  container: string;
  documents: DocumentSource;
  media: BlobReader;
}

export function openBlogBackend(config: BlogConfig): BlogBackend {
  if (config.source === "fixtures") {
    return {
      sourceName: "fixtures",
      container: "fixtures",
      documents: fixtureDocumentSource(config.fixturesDir),
      media: directoryBlobReader(path.join(config.fixturesDir, "blobs")),
    };
  }
  const credential = getCredential();
  return {
    sourceName: "cosmos",
    container: config.cosmos.container,
    documents: cosmosDocumentSource(config.cosmos, credential),
    media: azureBlobReader(config.blob, credential),
  };
}
