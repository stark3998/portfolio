/**
 * The home page's ways in, under the hero: "Start here" (the strongest article, or the Ignite 2026
 * hub while there is none) and "Now tracking" (the Ignite 2026 hub and when it last changed).
 * Pure functions, unit tested in test/entry-points.test.ts. Runs in Node directly too, so imports
 * carry explicit extensions.
 */
import type { BlogPost } from "./blog-types.ts";
import { igniteHubUpdated } from "./ignite2026.ts";
import { IGNITE_PATH, isIgnite2026 } from "./topics.ts";

/** An article needs at least this many cited sources to be the place to start. */
export const START_HERE_MIN_CITATIONS = 5;

export const IGNITE_HUB_TITLE = "Microsoft Ignite 2026";

export interface EntryPoint {
  href: string;
  title: string;
  kind: "article" | "hub";
}

type Candidate = Pick<BlogPost, "slug" | "title" | "schemaVersion" | "citations" | "wordCount" | "publishedAt">;

/**
 * The best first read: the article written to the current standard (a v2 document) that cites the
 * most sources (then the longer, then the newer one). Without one, the Ignite 2026 hub.
 */
export function startHere(posts: readonly Candidate[]): EntryPoint {
  const [best] = posts
    .filter((post) => post.schemaVersion === 2 && post.citations.length >= START_HERE_MIN_CITATIONS)
    .sort(
      (a, b) =>
        b.citations.length - a.citations.length ||
        (b.wordCount ?? 0) - (a.wordCount ?? 0) ||
        Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
    );
  return best
    ? { href: `/blog/${best.slug}`, title: best.title, kind: "article" }
    : { href: IGNITE_PATH, title: IGNITE_HUB_TITLE, kind: "hub" };
}

export interface Tracking extends EntryPoint {
  /** Articles in the hub; unknown while the blog cannot be read. */
  articles?: number;
  /** When the hub last changed (its newest post, or its tracker). */
  updated?: Date;
}

/** "Now tracking": the Ignite 2026 hub, its articles and when it last changed. */
export function nowTracking(
  posts: readonly Pick<BlogPost, "title" | "tags" | "publishedAt" | "updatedAt">[] | null,
): Tracking {
  return {
    href: IGNITE_PATH,
    title: IGNITE_HUB_TITLE,
    kind: "hub",
    ...(posts ? { articles: posts.filter(isIgnite2026).length, updated: igniteHubUpdated(posts) } : {}),
  };
}
