/**
 * The blog build step (`npm run blog:sync`, run by `prebuild` before `next build`):
 *
 * 1. read the configuration, failing loudly when it is missing (never an empty blog);
 * 2. read every renderable document and redirect stub from Cosmos DB with Entra ID (or, with
 *    BLOG_SOURCE=fixtures, from the committed fixtures in test/fixtures/blog);
 * 3. validate and sanitize them (blog-normalize.ts), failing on any contract violation;
 * 4. enforce the post-count floor (blog-manifest.ts);
 * 5. copy and verify every asset into public/blog-media (blog-assets.ts);
 * 6. write .blog-build/snapshot.json, which the pages read (src/lib/blog.ts).
 *
 * Runs in Node directly (scripts/sync-blog.ts, node:test), so imports carry explicit extensions.
 */
import fs from "node:fs";
import path from "node:path";
import { azureBlobReader, directoryBlobReader, readBlobSettings, syncAssets } from "./blog-assets.ts";
import type { AssetSyncResult, BlobReader, BlobSettings } from "./blog-assets.ts";
import {
  checkPostCount,
  describePostCountFailure,
  MANIFEST_RELATIVE_PATH,
  readManifest,
  serializeManifest,
  withContainer,
  writeManifestIfChanged,
} from "./blog-manifest.ts";
import { processDocuments } from "./blog-normalize.ts";
import type { ProcessedDocuments } from "./blog-normalize.ts";
import { formatUtcTimestamp, SNAPSHOT_RELATIVE_PATH, SNAPSHOT_VERSION } from "./blog-types.ts";
import type { BlogSnapshot } from "./blog-types.ts";
import { getBuildCredential, readCosmosSettings, readPublishedDocuments } from "./cosmos.ts";
import type { CosmosSettings, Environment, PublishedDocuments } from "./cosmos.ts";

export class BlogBuildError extends Error {
  name = "BlogBuildError";
}

export type BlogBuildConfig =
  | { source: "fixtures"; allowPostDrop: boolean }
  | { source: "cosmos"; allowPostDrop: boolean; cosmos: CosmosSettings; blob: BlobSettings };

export const FIXTURES_RELATIVE_DIR = "test/fixtures/blog";

/** Reads BLOG_SOURCE, ALLOW_POST_DROP, COSMOS_* and BLOB_*; throws listing everything missing. */
export function readBlogBuildConfig(env: Environment): BlogBuildConfig {
  const source = (env.BLOG_SOURCE ?? "").trim().toLowerCase() || "cosmos";
  const allowPostDrop = /^(?:1|true|yes)$/iu.test((env.ALLOW_POST_DROP ?? "").trim());
  if (source === "fixtures") return { source, allowPostDrop };
  if (source !== "cosmos") {
    throw new BlogBuildError(`BLOG_SOURCE must be "cosmos" (the default) or "fixtures", not ${JSON.stringify(env.BLOG_SOURCE)}`);
  }
  const cosmos = readCosmosSettings(env);
  const blob = readBlobSettings(env);
  if (!cosmos.settings || !blob.settings) {
    throw new BlogBuildError(
      [
        "Blog build configuration is missing or invalid, so the build stops instead of publishing an empty blog:",
        ...[...cosmos.problems, ...blob.problems].map((problem) => `  - ${problem}`),
        "Set these variables (README.md, section Blog pipeline), or build offline from the committed",
        "fixtures with BLOG_SOURCE=fixtures.",
      ].join("\n")
    );
  }
  return { source, allowPostDrop, cosmos: cosmos.settings, blob: blob.settings };
}

/** How many posts the site renders, newest first: BLOG_MAX_POSTS (default 50, 0 = all). */
export const DEFAULT_MAX_POSTS = 50;

export function readMaxPosts(env: Environment): number {
  const raw = (env.BLOG_MAX_POSTS ?? "").trim();
  if (raw === "") return DEFAULT_MAX_POSTS;
  if (!/^\d+$/u.test(raw)) throw new BlogBuildError(`BLOG_MAX_POSTS must be a whole number (0 = all posts), not ${JSON.stringify(raw)}`);
  return Number.parseInt(raw, 10);
}

function publishedAtOf(doc: unknown): string {
  const value = typeof doc === "object" && doc !== null ? (doc as Record<string, unknown>).publishedAt : undefined;
  return typeof value === "string" ? value : "";
}

/** Documents sorted by publishedAt, newest first (ISO-8601 UTC strings compare as text). */
export function newestFirst<T>(documents: readonly T[]): T[] {
  return [...documents].sort((a, b) => publishedAtOf(b).localeCompare(publishedAtOf(a)));
}

/** Fixture documents, filtered exactly like the two Cosmos queries in cosmos.ts. */
export function readFixtureDocuments(root: string, now: Date): PublishedDocuments {
  const file = path.join(root, FIXTURES_RELATIVE_DIR, "documents.json");
  const documents: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(documents)) throw new BlogBuildError(`${file} must hold an array of documents`);
  const stamp = formatUtcTimestamp(now);
  const fields = (doc: unknown): Record<string, unknown> =>
    typeof doc === "object" && doc !== null ? (doc as Record<string, unknown>) : {};
  return {
    renderable: documents.filter((doc) => {
      const { status, schemaVersion, publishedAt } = fields(doc);
      return (status === "published" || schemaVersion === undefined) && typeof publishedAt === "string" && publishedAt <= stamp;
    }),
    redirects: documents.filter((doc) => fields(doc).status === "redirect"),
  };
}

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
}

export interface SyncResult {
  snapshot: BlogSnapshot;
  counts: ProcessedDocuments["counts"];
  assets: AssetSyncResult;
  /** Post-count manifest: skipped for fixture builds. */
  manifest: { state: "updated" | "unchanged" | "skipped"; text?: string };
}

export async function syncBlog(options: {
  root: string;
  env: Environment;
  log: Logger;
  now?: Date;
}): Promise<SyncResult> {
  const { root, env, log } = options;
  const now = options.now ?? new Date();
  const config = readBlogBuildConfig(env);

  let documents: PublishedDocuments;
  let reader: BlobReader;
  let container: string;
  if (config.source === "fixtures") {
    log.warn(`BLOG_SOURCE=fixtures: building from ${FIXTURES_RELATIVE_DIR} (offline build, never deploy it)`);
    documents = readFixtureDocuments(root, now);
    reader = directoryBlobReader(path.join(root, FIXTURES_RELATIVE_DIR, "blobs"));
    container = "fixtures";
  } else {
    const { cosmos, blob } = config;
    log.info(`reading ${cosmos.database}/${cosmos.container} at ${cosmos.endpoint} with Entra ID`);
    const credential = getBuildCredential();
    documents = await readPublishedDocuments(cosmos, now, credential);
    reader = azureBlobReader(blob, credential);
    container = cosmos.container;
  }
  log.info(`${documents.renderable.length} renderable document(s), ${documents.redirects.length} redirect stub(s)`);

  const maxPosts = readMaxPosts(env);
  if (maxPosts > 0 && documents.renderable.length > maxPosts) {
    log.info(`BLOG_MAX_POSTS=${maxPosts}: rendering the newest ${maxPosts} of ${documents.renderable.length} posts`);
    documents = { ...documents, renderable: newestFirst(documents.renderable).slice(0, maxPosts) };
  }

  const processed = processDocuments(documents.renderable, documents.redirects, now);
  for (const notice of processed.notices) log.info(notice);
  if (processed.errors.length > 0) {
    throw new BlogBuildError(
      [
        `${processed.errors.length} contract violation(s) in ${container}; the build stops (the live site keeps the last good build):`,
        ...processed.errors.map((error) => `  - ${error}`),
      ].join("\n")
    );
  }

  const manifestFile = path.join(root, MANIFEST_RELATIVE_PATH);
  const manifest = config.source === "cosmos" ? readManifest(manifestFile) : undefined;
  const slugs = processed.posts.map((post) => post.slug);
  if (manifest) {
    const check = checkPostCount(manifest.containers[container], slugs);
    if (!check.ok) {
      const message = describePostCountFailure(container, check);
      if (!config.allowPostDrop) throw new BlogBuildError(message);
      log.warn(`ALLOW_POST_DROP is set: continuing despite the drop.\n${message}`);
    }
  }

  const assets = await syncAssets(processed.assets, reader, path.join(root, "public"));

  const snapshot: BlogSnapshot = {
    snapshotVersion: SNAPSHOT_VERSION,
    generatedAt: formatUtcTimestamp(now),
    source: config.source,
    container,
    posts: processed.posts,
    redirects: processed.redirects,
  };
  const snapshotFile = path.join(root, SNAPSHOT_RELATIVE_PATH);
  fs.mkdirSync(path.dirname(snapshotFile), { recursive: true });
  fs.writeFileSync(snapshotFile, JSON.stringify(snapshot));

  let manifestResult: SyncResult["manifest"] = { state: "skipped" };
  if (manifest) {
    const next = withContainer(manifest, container, slugs);
    manifestResult = {
      state: writeManifestIfChanged(manifestFile, next) ? "updated" : "unchanged",
      text: serializeManifest(next),
    };
  }
  return { snapshot, counts: processed.counts, assets, manifest: manifestResult };
}
