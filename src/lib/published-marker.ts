import type { BlogPost } from "./blog-types.ts";

/**
 * `<meta name="bw-updated-at" content="...">` on every article page, with the document's updatedAt
 * exactly as stored. Blog Writer's publish job (domain.articles.PUBLISHED_MARKER_NAME) polls the
 * page after a publish until the marker equals the updatedAt it just wrote: a 200 with the old
 * version is not enough.
 */
export const PUBLISHED_MARKER_NAME = "bw-updated-at";

/** For the metadata API's `other` field. */
export function publishedMarker(post: Pick<BlogPost, "documentUpdatedAt">): Record<string, string> {
  return post.documentUpdatedAt === undefined ? {} : { [PUBLISHED_MARKER_NAME]: post.documentUpdatedAt };
}
