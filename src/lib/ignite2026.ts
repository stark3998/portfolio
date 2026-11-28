/**
 * The Microsoft Ignite 2026 announcement tracker on /ignite-2026: one row per announcement, with
 * its product, the feature, its status (GA or preview), the day it was announced, Microsoft's own
 * sources and, where there is one, the post on this site that covers it. Each row has an anchor
 * (/ignite-2026#<anchor>) that others can link to.
 *
 * The list is empty until rows are checked against their official sources; while it is empty the
 * page lists the posts only. When adding or changing rows, set IGNITE_2026_UPDATED to the day of
 * the change: it dates the hub (the home page's "Now tracking" and the sitemap).
 *
 * Pure data and functions, unit tested in test/ignite2026.test.ts. Runs in Node directly too, so
 * imports carry explicit extensions.
 */
import type { BlogPostMeta } from "./blog-types.ts";
import { isIgnite2026 } from "./topics.ts";

export const ANNOUNCEMENT_STATUSES = ["GA", "Preview"] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

export interface OfficialSource {
  /** What the page is, as the table shows it: "Book of News", "Microsoft Learn: Agent ID". */
  title: string;
  /** https, on Microsoft's own sites. */
  url: string;
}

export interface IgniteAnnouncement {
  /** The product as Microsoft names it: "Microsoft Entra". */
  product: string;
  /** The feature or change: "Agent ID for local agents". */
  feature: string;
  status: AnnouncementStatus;
  /** The day it was announced, YYYY-MM-DD. */
  announced: string;
  /** Microsoft's own sources (the Book of News, product blogs, Microsoft Learn): at least one. */
  sources: readonly OfficialSource[];
  /** The slug of the post on this site that covers it. */
  relatedPost?: string;
  /**
   * The row's anchor. By default it is made from the product and the feature; set it to keep old
   * links working when either is renamed.
   */
  anchor?: string;
}

/** The day the rows last changed (YYYY-MM-DD), or null while there are none. */
export const IGNITE_2026_UPDATED: string | null = null;

/** The announcements, in the order the table shows them. */
export const IGNITE_2026_ANNOUNCEMENTS: readonly IgniteAnnouncement[] = [];

const DATE = /^\d{4}-\d{2}-\d{2}$/u;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** "Microsoft Entra" + "Agent ID for local agents" -> "microsoft-entra-agent-id-for-local-agents". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 80)
    .replace(/-+$/u, "");
}

export function announcementAnchor(announcement: Pick<IgniteAnnouncement, "product" | "feature" | "anchor">): string {
  return announcement.anchor ?? slugify(`${announcement.product} ${announcement.feature}`);
}

function isDate(value: string): boolean {
  return DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
}

/** What is wrong with a list of rows (and its updated date), if anything: one message per problem. */
export function trackerProblems(
  announcements: readonly IgniteAnnouncement[],
  updated: string | null,
): string[] {
  const problems: string[] = [];
  const anchors = new Set<string>();
  for (const row of announcements) {
    const anchor = announcementAnchor(row);
    const name = `${row.product}: ${row.feature}`;
    if (!row.product.trim() || !row.feature.trim()) problems.push(`${name}: product and feature are required`);
    if (!SLUG.test(anchor)) problems.push(`${name}: the anchor "${anchor}" is not lowercase words joined by dashes`);
    if (anchors.has(anchor)) problems.push(`${name}: the anchor "${anchor}" is used twice`);
    anchors.add(anchor);
    if (!(ANNOUNCEMENT_STATUSES as readonly string[]).includes(row.status)) problems.push(`${name}: unknown status ${row.status}`);
    if (!isDate(row.announced)) problems.push(`${name}: announced must be a YYYY-MM-DD date`);
    if (row.sources.length === 0) problems.push(`${name}: at least one official source is required`);
    for (const source of row.sources) {
      let url: URL | undefined;
      try {
        url = new URL(source.url);
      } catch {
        url = undefined;
      }
      if (url?.protocol !== "https:") problems.push(`${name}: the source "${source.title}" must be an https link`);
      if (!source.title.trim()) problems.push(`${name}: a source has no title`);
    }
    if (row.relatedPost !== undefined && !SLUG.test(row.relatedPost)) {
      problems.push(`${name}: relatedPost must be a post slug`);
    }
    if (updated && isDate(row.announced) && row.announced > updated) {
      problems.push(`${name}: announced after the list was last updated (${updated})`);
    }
  }
  if (announcements.length > 0 && (!updated || !isDate(updated))) {
    problems.push("IGNITE_2026_UPDATED must be the YYYY-MM-DD day the rows last changed");
  }
  return problems;
}

/**
 * When the Ignite 2026 hub last changed: its newest post's publication or update, or the day the
 * tracker rows last changed, whichever is later.
 */
export function igniteHubUpdated(
  posts: readonly Pick<BlogPostMeta, "title" | "tags" | "publishedAt" | "updatedAt">[],
  trackerUpdated: string | null = IGNITE_2026_ANNOUNCEMENTS.length > 0 ? IGNITE_2026_UPDATED : null,
): Date | undefined {
  const times = posts
    .filter(isIgnite2026)
    .map((post) => Date.parse(post.updatedAt ?? post.publishedAt))
    .filter((time) => !Number.isNaN(time));
  if (trackerUpdated && isDate(trackerUpdated)) times.push(Date.parse(`${trackerUpdated}T00:00:00Z`));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}
