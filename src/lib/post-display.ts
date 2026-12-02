import type { BlogPostMeta, HeroImage, ImageVariant } from "./blog-types.ts";

/**
 * Display decisions for posts in lists and on article pages. Pure functions, so they are unit
 * tested (test/post-display.test.ts).
 */

/** The Open Graph PNG Blog Writer renders for every post is named og-<sha>.png. */
const OG_FILE = /\/og-[^/]+\.png$/iu;

/**
 * Whether a post's hero is only its title card: the rendered Open Graph PNG (the post title on a
 * blue gradient) reused as the hero, as migrated v1 posts have it. Those duplicate the headline
 * and clash with the site, so lists and article pages show real hero images only.
 */
export function isTitleCard(post: Pick<BlogPostMeta, "heroImage" | "ogImage">): boolean {
  const hero = post.heroImage;
  if (!hero) return false;
  if (post.ogImage && hero.url === post.ogImage.url) return true;
  return OG_FILE.test(hero.url);
}

/** The hero image worth showing, or undefined for none and for title cards. */
export function displayHero(post: Pick<BlogPostMeta, "heroImage" | "ogImage">): HeroImage | undefined {
  return post.heroImage && !isTitleCard(post) ? post.heroImage : undefined;
}

/**
 * srcset for an image's renditions, narrowest first as the post lists them (BlogPostMeta
 * imageVariants): "<url> 640w, <url> 960w, <url> 1200w, <url> 1536w" for a hero. Undefined without
 * a choice to offer.
 */
export function srcSetOf(variants: readonly ImageVariant[] | undefined): string | undefined {
  if (!variants || variants.length < 2) return undefined;
  return variants.map((variant) => `${variant.url} ${variant.width}w`).join(", ");
}

/** The host a post's source URL points at, without "www.": thomasmaurer.ch. Undefined when there is none. */
export function sourceHost(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.hostname.replace(/^www\./u, "") : undefined;
  } catch {
    return undefined;
  }
}

/** "Nov 28, 2026" (short) or "November 28, 2026" (long), in UTC like the stored timestamps. */
export function formatPostDate(iso: string, month: "short" | "long" = "short"): string {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month, day: "numeric", timeZone: "UTC" });
}

/** What a post card shows (home, blog index, hubs, related posts): no HTML, the hero only when real. */
export interface PostSummary {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  readingTimeMinutes?: number;
  heroImage?: HeroImage;
  /** The hero image's renditions, for its srcset (when Blog Writer lists width variants of it). */
  heroVariants?: ImageVariant[];
  tags: string[];
  pillar?: string;
}

export function toLatestWritingPost(post: BlogPostMeta): PostSummary {
  const hero = displayHero(post);
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    publishedAt: post.publishedAt,
    readingTimeMinutes: post.readingTimeMinutes,
    heroImage: hero,
    heroVariants: hero ? post.imageVariants?.get(hero.url) : undefined,
    tags: post.tags,
    pillar: post.pillar,
  };
}

/** Same as toLatestWritingPost: the card fields of any post. */
export const toPostSummary = toLatestWritingPost;

/**
 * Updated after it was published, on a later day: worth an "Updated <date>" next to the
 * publication date. A fix on the day of publishing would only repeat the same date.
 */
export function wasUpdated(post: Pick<BlogPostMeta, "publishedAt" | "updatedAt">): boolean {
  if (!post.updatedAt) return false;
  const published = Date.parse(post.publishedAt);
  const updated = Date.parse(post.updatedAt);
  if (Number.isNaN(published) || Number.isNaN(updated) || updated <= published) return false;
  return post.updatedAt.slice(0, 10) !== post.publishedAt.slice(0, 10);
}

/** Every rendered part of the post's series, in part order, the post itself included. */
export function seriesParts<T extends Pick<BlogPostMeta, "slug" | "series" | "publishedAt">>(
  post: Pick<BlogPostMeta, "slug" | "series">,
  candidates: readonly T[],
): T[] {
  const id = post.series?.id;
  if (!id) return [];
  return candidates
    .filter((candidate) => candidate.series?.id === id)
    .sort((a, b) => (a.series?.part ?? 0) - (b.series?.part ?? 0) || a.slug.localeCompare(b.slug));
}

/**
 * Up to `limit` other posts related to `post`: shared tags count twice as much as a shared pillar
 * (or category); ties go to the newer post. Posts with nothing in common are left out.
 */
export function relatedPosts<T extends Pick<BlogPostMeta, "slug" | "tags" | "pillar" | "category" | "publishedAt">>(
  post: Pick<BlogPostMeta, "slug" | "tags" | "pillar" | "category">,
  candidates: readonly T[],
  limit = 3,
): T[] {
  const tags = new Set(post.tags.map((tag) => tag.toLowerCase()));
  const group = (post.pillar ?? post.category ?? "").toLowerCase();
  return candidates
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate) => {
      const shared = candidate.tags.filter((tag) => tags.has(tag.toLowerCase())).length;
      const sameGroup = group !== "" && (candidate.pillar ?? candidate.category ?? "").toLowerCase() === group;
      return { candidate, score: shared * 2 + (sameGroup ? 1 : 0) };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || Date.parse(b.candidate.publishedAt) - Date.parse(a.candidate.publishedAt))
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}

/**
 * Makes the parts of sanitized article HTML that scroll sideways on small screens reachable and
 * named for keyboard and screen-reader users, when src/lib/article-html.ts could not prepare it
 * (that pass names each table's region after the heading above it, on the parsed tree):
 *
 * - each <table> goes in a scroll container (display: block on the table would give up table
 *   semantics), focusable, a region named "Table <n>";
 * - each <pre> code block becomes focusable, a region named "Code sample <n>". Chrome and Firefox
 *   make scrollable areas focusable on their own; Safari does not.
 *
 * What is in a region already keeps it (an article's tables are all in one, or none is), so
 * preparing twice, or after article-html.ts, changes nothing.
 */
export function prepareScrollers(html: string): string {
  let table = 0;
  let code = 0;
  const tables = /<div class="table-scroll"/u.test(html)
    ? html
    : html
        .replace(/<table\b/giu, () => `<div class="table-scroll" tabindex="0" role="region" aria-label="Table ${++table}"><table`)
        .replace(/<\/table>/giu, "</table></div>");
  return tables.replace(/<pre\b(?![^>]*\srole=)/giu, () => `<pre tabindex="0" role="region" aria-label="Code sample ${++code}"`);
}
