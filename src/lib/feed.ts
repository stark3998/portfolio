/**
 * RSS 2.0 feeds: the feed of all writing (/blog/rss.xml: posts and repo artifacts) and one per
 * topic hub (/topics/<pillar>/rss.xml). Each post carries its whole sanitized article in
 * content:encoded, hero image first, with links and media made absolute, so a reader shows the
 * article as the site does. The channel names its author with dc:creator (RSS's <author> wants an
 * email address) and its image is public/feed-icon.png.
 *
 * Pure functions: unit tested in test/feed.test.ts. Runs in Node directly too, so imports carry
 * explicit extensions.
 */
import type { BlogPost } from "./blog-types.ts";
import { acceptsGzip, gzip, matchesEtag, notModifiedSince, weakEtag } from "./http-cache.ts";
import { displayHero } from "./post-display.ts";

/** How long readers may cache a feed, in minutes (<ttl>). Posts show on the site within a minute. */
export const FEED_TTL_MINUTES = 60;

/**
 * How many items a feed carries, newest first. Each carries its whole article, so an uncapped feed of
 * every post would run to megabytes on every poll; readers only need what is new.
 */
export const FEED_ITEMS = 30;

/** The channel image: 144 px, RSS's widest. */
export const FEED_IMAGE = { path: "/feed-icon.png", width: 144, height: 144 } as const;

export interface FeedItem {
  title: string;
  /** The page, absolute. */
  url: string;
  publishedAt: string;
  updatedAt?: string;
  /** Plain text. */
  summary: string;
  categories: readonly string[];
  /** The full HTML for content:encoded, with absolute URLs. */
  html?: string;
}

export interface FeedChannel {
  title: string;
  /** The page the feed follows, absolute. */
  link: string;
  /** The feed's own URL, absolute. */
  self: string;
  description: string;
  /** The channel image, absolute. */
  imageUrl: string;
  author: string;
  items: readonly FeedItem[];
}

/** Characters XML 1.0 does not allow; with the u flag, the surrogate range matches lone surrogates only. */
const INVALID_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF\uD800-\uDFFF]/gu;

function clean(text: string): string {
  return text.replace(INVALID_XML, "");
}

export function escapeXml(text: string): string {
  return clean(text)
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&apos;");
}

/** Text as a CDATA section; a "]]>" inside is split across two sections. */
export function cdata(text: string): string {
  return `<![CDATA[${clean(text).replace(/\]\]>/gu, "]]]]><![CDATA[>")}]]>`;
}

/**
 * Sanitized article HTML with its site-relative links and media (/blog-media/..., /blog/...) and
 * in-page anchors (#fn1) made absolute: feed readers resolve relative URLs against the feed, if at
 * all. Attribute values are left as serialized (entities included); only the prefix changes.
 */
export function absoluteHtml(html: string, pageUrl: string): string {
  const origin = new URL(pageUrl).origin;
  return html.replace(/(\s(?:href|src))="([^"]*)"/gu, (match, name: string, value: string) => {
    if (value.startsWith("/") && !value.startsWith("//")) return `${name}="${origin}${value}"`;
    if (value.startsWith("#")) return `${name}="${pageUrl}${value}"`;
    return match;
  });
}

/** A post as a feed item: the article HTML, with its hero image (when it has a real one) first. */
export function postFeedItem(post: BlogPost, siteUrl: string): FeedItem {
  const url = `${siteUrl}/blog/${post.slug}`;
  const hero = displayHero(post);
  const heroHtml = hero
    ? `<p><img src="${escapeXml(hero.url)}" alt="${escapeXml(hero.alt)}" width="${hero.width}" height="${hero.height}"></p>\n`
    : "";
  return {
    title: post.title,
    url,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    summary: post.excerpt,
    categories: post.tags.length > 0 ? post.tags : post.category ? [post.category] : [],
    html: absoluteHtml(heroHtml + post.htmlContent, url),
  };
}

/** When the feed last changed: the newest publication or update among its items. */
export function lastChanged(items: readonly Pick<FeedItem, "publishedAt" | "updatedAt">[]): Date | undefined {
  const times = items
    .map((item) => Date.parse(item.updatedAt ?? item.publishedAt))
    .filter((time) => !Number.isNaN(time));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

function rfc822(iso: string): string {
  return new Date(iso).toUTCString();
}

export function renderRss(channel: FeedChannel): string {
  const updated = lastChanged(channel.items);
  const items = channel.items
    .map((item) =>
      [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(item.url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(item.url)}</guid>`,
        `      <pubDate>${rfc822(item.publishedAt)}</pubDate>`,
        `      <dc:creator>${escapeXml(channel.author)}</dc:creator>`,
        `      <description>${escapeXml(item.summary)}</description>`,
        ...(item.html ? [`      <content:encoded>${cdata(item.html)}</content:encoded>`] : []),
        ...item.categories.map((category) => `      <category>${escapeXml(category)}</category>`),
        "    </item>",
      ].join("\n"),
    )
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    "  <channel>",
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(channel.link)}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <atom:link href="${escapeXml(channel.self)}" rel="self" type="application/rss+xml"/>`,
    "    <language>en-us</language>",
    ...(updated ? [`    <lastBuildDate>${updated.toUTCString()}</lastBuildDate>`] : []),
    `    <ttl>${FEED_TTL_MINUTES}</ttl>`,
    "    <image>",
    `      <url>${escapeXml(channel.imageUrl)}</url>`,
    `      <title>${escapeXml(channel.title)}</title>`,
    `      <link>${escapeXml(channel.link)}</link>`,
    `      <width>${FEED_IMAGE.width}</width>`,
    `      <height>${FEED_IMAGE.height}</height>`,
    "    </image>",
    ...(items ? [items] : []),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

/**
 * The response for a rendered feed: gzip when the client takes it (a full feed is hundreds of KB of
 * HTML), a weak ETag and Last-Modified (the channel's lastBuildDate), and 304 Not Modified when the
 * reader already has this version, so polling costs a few bytes.
 */
export function rssResponse(xml: string, request?: Request, lastModified?: Date): Response {
  const etag = weakEtag(xml);
  const headers: Record<string, string> = {
    "content-type": "application/rss+xml; charset=UTF-8",
    "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
    etag,
    vary: "Accept-Encoding",
    ...(lastModified ? { "last-modified": lastModified.toUTCString() } : {}),
  };
  const ifNoneMatch = request?.headers.get("if-none-match");
  const notModified = ifNoneMatch
    ? matchesEtag(ifNoneMatch, etag)
    : notModifiedSince(request?.headers.get("if-modified-since"), lastModified);
  if (notModified) return new Response(null, { status: 304, headers });
  if (acceptsGzip(request?.headers.get("accept-encoding"))) {
    const body = gzip(xml);
    return new Response(body, { headers: { ...headers, "content-encoding": "gzip", "content-length": String(body.byteLength) } });
  }
  return new Response(xml, { headers });
}
