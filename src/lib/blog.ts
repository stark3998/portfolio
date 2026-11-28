import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_COSMOS_CONTAINER,
  SNAPSHOT_RELATIVE_PATH,
  SNAPSHOT_VERSION,
  type BlogPost,
  type BlogPostMeta,
  type BlogRedirect,
  type BlogSnapshot,
} from "./blog-types";

export type { BlogPost, BlogPostMeta, BlogRedirect } from "./blog-types";

/**
 * Blog data for the pages, read from the snapshot that `npm run blog:sync` (run by `prebuild`)
 * writes after reading Cosmos DB, validating every document against the published-blogs contract
 * and sanitizing its HTML. Pages never talk to Cosmos DB themselves.
 */
let cached: BlogSnapshot | null = null;

function snapshotPath(): string {
  return path.join(process.cwd(), SNAPSHOT_RELATIVE_PATH);
}

function loadSnapshot(): BlogSnapshot {
  // `next dev` keeps modules alive across requests: re-read so a new sync shows up.
  if (cached && process.env.NODE_ENV === "production") return cached;

  const file = snapshotPath();
  if (!fs.existsSync(file)) {
    throw new Error(
      `Blog snapshot ${SNAPSHOT_RELATIVE_PATH} is missing. \`npm run build\` creates it (prebuild); for ` +
        "`next dev` run `npm run blog:sync` first, or `BLOG_SOURCE=fixtures npm run blog:sync` offline."
    );
  }
  const snapshot = JSON.parse(fs.readFileSync(file, "utf8")) as BlogSnapshot;
  if (snapshot.snapshotVersion !== SNAPSHOT_VERSION) {
    throw new Error(`Blog snapshot version ${snapshot.snapshotVersion} is not ${SNAPSHOT_VERSION}: run \`npm run blog:sync\``);
  }

  // Never ship a snapshot from another source than the one this build was asked for (for example
  // a fixture snapshot left over from an offline build).
  const source = (process.env.BLOG_SOURCE ?? "").trim().toLowerCase() || "cosmos";
  const container = source === "fixtures" ? "fixtures" : process.env.COSMOS_CONTAINER?.trim() || DEFAULT_COSMOS_CONTAINER;
  if (snapshot.source !== source || snapshot.container !== container) {
    throw new Error(
      `Blog snapshot is from ${snapshot.source}/${snapshot.container}, but this build expects ` +
        `${source}/${container}: run \`npm run blog:sync\` with the same environment as the build`
    );
  }
  cached = snapshot;
  return snapshot;
}

/** Renderable posts (published, publishedAt passed), newest first. */
export async function getAllPosts(): Promise<BlogPostMeta[]> {
  return loadSnapshot().posts;
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  return loadSnapshot().posts.find((post) => post.slug === slug) ?? null;
}

/** Redirect stubs whose target is a rendered post (renamed slugs). */
export async function getRedirects(): Promise<BlogRedirect[]> {
  return loadSnapshot().redirects;
}

export async function getRedirect(slug: string): Promise<BlogRedirect | null> {
  return loadSnapshot().redirects.find((redirect) => redirect.slug === slug) ?? null;
}
