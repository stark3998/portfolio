/**
 * The editorial standards (/editorial): how articles are made, sourced, corrected and credited,
 * and the "Report an error" link every article carries. Facts only; the page says them in full.
 */
import type { BlogPost } from "./blog-types.ts";
import { EMAIL } from "./profile.ts";

export const EDITORIAL_PATH = "/editorial";

/** The day the standards last changed (YYYY-MM-DD): shown on the page. Update it with the text. */
export const EDITORIAL_UPDATED = "2026-11-30";

/** A mailto link that reports an error in an article, with its title and address filled in. */
export function reportErrorHref(title: string, url: string): string {
  const subject = `Correction: ${title}`;
  const body = `Article: ${url}\n\nWhat is wrong, and the source that shows it:\n`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Whether a post was written to the editorial standards: a current (v2) article that cites its
 * sources. The posts migrated from the earlier, automated pipeline are v2 documents too, but they
 * cite nothing, so citations, not the schema version, tell them apart.
 */
export function meetsEditorialStandards(post: Pick<BlogPost, "schemaVersion" | "citations">): boolean {
  return post.schemaVersion === 2 && post.citations.length > 0;
}
