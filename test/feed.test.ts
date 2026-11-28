/**
 * The RSS feeds (src/lib/feed.ts): whole articles in content:encoded with absolute URLs, the
 * channel image, dc:creator, permalink guids and a last-build date taken from the items.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { BlogPost } from "../src/lib/blog-types.ts";
import { gunzipSync } from "node:zlib";
import { absoluteHtml, cdata, escapeXml, lastChanged, postFeedItem, renderRss, rssResponse, type FeedChannel } from "../src/lib/feed.ts";
import { acceptsGzip, matchesEtag, notModifiedSince } from "../src/lib/http-cache.ts";

const SITE = "https://jatinmadan.com";

function post(overrides: Partial<BlogPost> = {}): BlogPost {
  return {
    id: "a-post",
    slug: "a-post",
    title: "Agents & identity: <the> short version",
    excerpt: "What changed, in two sentences.",
    publishedAt: "2026-11-20T15:00:00Z",
    updatedAt: "2026-11-24T09:30:00Z",
    schemaVersion: 2,
    type: "article",
    tags: ["agents", "identity"],
    htmlContent:
      '<p>See <a href="/blog/other-post">the other post</a> and the source.<sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup></p>\n' +
      '<p><img src="/blog-media/a-post/diagram-0123456789ab.svg" alt="Diagram" width="600" height="400"></p>\n' +
      '<p><a href="https://learn.microsoft.com/en-us/entra/">Microsoft Learn</a></p>',
    toc: [],
    citations: [],
    corrections: [],
    ...overrides,
  };
}

function channel(items: FeedChannel["items"]): FeedChannel {
  return {
    title: "Jatin Madan: writing",
    link: `${SITE}/blog`,
    self: `${SITE}/blog/rss.xml`,
    description: "Articles & artifacts",
    imageUrl: `${SITE}/feed-icon.png`,
    author: "Jatin Madan",
    items,
  };
}

describe("feed text", () => {
  test("XML text is escaped and stripped of characters XML cannot carry", () => {
    assert.equal(escapeXml(`a & b < c > "d" 'e'`), "a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;");
    assert.equal(escapeXml("bell\u0007 and lone \uD800 surrogate"), "bell and lone  surrogate");
    assert.equal(escapeXml("emoji 🙂 stays"), "emoji 🙂 stays");
  });

  test("a ]]> inside HTML cannot end its CDATA section", () => {
    assert.equal(cdata("<p>a]]>b</p>"), "<![CDATA[<p>a]]]]><![CDATA[>b</p>]]>");
  });

  test("site-relative links and media, and in-page anchors, become absolute", () => {
    const html = absoluteHtml(
      '<a href="/blog/x">x</a><img src="/blog-media/p/a.png"><a href="#fn2">2</a><a href="https://example.com/?a=1&amp;b=2">e</a><a href="//cdn.example">c</a>',
      `${SITE}/blog/p`,
    );
    assert.equal(
      html,
      `<a href="${SITE}/blog/x">x</a><img src="${SITE}/blog-media/p/a.png"><a href="${SITE}/blog/p#fn2">2</a><a href="https://example.com/?a=1&amp;b=2">e</a><a href="//cdn.example">c</a>`,
    );
  });
});

describe("feed items", () => {
  test("a post carries its whole article, with absolute URLs, and its tags", () => {
    const item = postFeedItem(post(), SITE);
    assert.equal(item.url, `${SITE}/blog/a-post`);
    assert.deepEqual(item.categories, ["agents", "identity"]);
    assert.ok(item.html?.includes(`href="${SITE}/blog/other-post"`));
    assert.ok(item.html?.includes(`href="${SITE}/blog/a-post#fn1"`));
    assert.ok(item.html?.includes(`src="${SITE}/blog-media/a-post/diagram-0123456789ab.svg"`));
    assert.ok(item.html?.includes('href="https://learn.microsoft.com/en-us/entra/"'));
  });

  test("a real hero image leads the article; a title card does not", () => {
    const hero = { url: "/blog-media/a-post/hero-0123456789ab.webp", alt: "A gate on a lane", width: 1536, height: 1024 };
    const withHero = postFeedItem(post({ heroImage: hero }), SITE);
    assert.ok(
      withHero.html?.startsWith(`<p><img src="${SITE}/blog-media/a-post/hero-0123456789ab.webp" alt="A gate on a lane"`),
    );
    const card = { url: "/blog-media/a-post/og-0123456789ab.png", width: 1200, height: 630 };
    const titleCard = postFeedItem(post({ heroImage: { ...card, alt: "Title" }, ogImage: card }), SITE);
    assert.ok(titleCard.html?.startsWith("<p>See "));
  });

  test("the feed changed when its newest item was published or updated", () => {
    assert.equal(
      lastChanged([
        { publishedAt: "2026-11-20T15:00:00Z", updatedAt: "2026-11-24T09:30:00Z" },
        { publishedAt: "2026-11-22T08:00:00Z" },
      ])?.toISOString(),
      "2026-11-24T09:30:00.000Z",
    );
    assert.equal(lastChanged([]), undefined);
  });
});

describe("the RSS document", () => {
  const xml = renderRss(channel([postFeedItem(post(), SITE)]));

  test("declares the namespaces it uses and describes the channel", () => {
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"'));
    for (const ns of ['xmlns:atom="http://www.w3.org/2005/Atom"', 'xmlns:content="http://purl.org/rss/1.0/modules/content/"', 'xmlns:dc="http://purl.org/dc/elements/1.1/"']) {
      assert.ok(xml.includes(ns), ns);
    }
    assert.ok(xml.includes(`<atom:link href="${SITE}/blog/rss.xml" rel="self" type="application/rss+xml"/>`));
    assert.ok(xml.includes("<description>Articles &amp; artifacts</description>"));
    assert.ok(xml.includes("<ttl>60</ttl>"));
    assert.ok(xml.includes("<lastBuildDate>Tue, 24 Nov 2026 09:30:00 GMT</lastBuildDate>"));
  });

  test("has a channel image whose title and link match the channel's", () => {
    assert.ok(
      xml.includes(
        `<image>\n      <url>${SITE}/feed-icon.png</url>\n      <title>Jatin Madan: writing</title>\n      <link>${SITE}/blog</link>\n      <width>144</width>\n      <height>144</height>\n    </image>`,
      ),
    );
  });

  test("items have a permalink guid, dc:creator, the summary and the whole article", () => {
    assert.ok(xml.includes("<title>Agents &amp; identity: &lt;the&gt; short version</title>"));
    assert.ok(xml.includes(`<guid isPermaLink="true">${SITE}/blog/a-post</guid>`));
    assert.ok(xml.includes("<pubDate>Fri, 20 Nov 2026 15:00:00 GMT</pubDate>"));
    assert.ok(xml.includes("<dc:creator>Jatin Madan</dc:creator>"));
    assert.ok(!xml.includes("<author>"));
    assert.ok(xml.includes("<description>What changed, in two sentences.</description>"));
    assert.match(xml, /<content:encoded><!\[CDATA\[<p>See <a href="https:\/\/jatinmadan\.com\/blog\/other-post">/u);
    assert.ok(xml.includes("<category>agents</category><") || xml.includes("<category>agents</category>\n"));
    assert.equal((xml.match(/<item>/gu) ?? []).length, 1);
    assert.equal((xml.match(/<\/item>/gu) ?? []).length, 1);
  });

  test("an empty feed has no items and no last-build date", () => {
    const empty = renderRss(channel([]));
    assert.ok(!empty.includes("<item>"));
    assert.ok(!empty.includes("<lastBuildDate>"));
    assert.ok(empty.includes("</channel>\n</rss>"));
  });
});

describe("the feed response", () => {
  const xml = renderRss(channel([postFeedItem(post(), SITE)]));
  const changed = new Date("2026-11-24T09:30:00Z");
  const request = (headers: Record<string, string>) => new Request(`${SITE}/blog/rss.xml`, { headers });

  test("is gzipped for a client that takes it, with a weak ETag and Last-Modified", async () => {
    const response = rssResponse(xml, request({ "accept-encoding": "gzip, deflate, br" }), changed);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-encoding"), "gzip");
    assert.equal(response.headers.get("vary"), "Accept-Encoding");
    assert.match(response.headers.get("etag") ?? "", /^W\/"[0-9a-f]{40}"$/u);
    assert.equal(response.headers.get("last-modified"), changed.toUTCString());
    assert.equal(gunzipSync(Buffer.from(await response.arrayBuffer())).toString("utf8"), xml);
  });

  test("answers 304 when the reader has this version, by ETag or by date", () => {
    const etag = rssResponse(xml).headers.get("etag") ?? "";
    assert.equal(rssResponse(xml, request({ "if-none-match": etag }), changed).status, 304);
    assert.equal(rssResponse(xml, request({ "if-modified-since": changed.toUTCString() }), changed).status, 304);
    assert.equal(rssResponse(xml, request({ "if-modified-since": "Sat, 21 Nov 2026 00:00:00 GMT" }), changed).status, 200);
    // If-None-Match wins over the date: a different version is sent even if the date says not modified.
    assert.equal(rssResponse(xml, request({ "if-none-match": 'W/"other"', "if-modified-since": changed.toUTCString() }), changed).status, 200);
  });

  test("plain text for a client that does not take gzip", async () => {
    const response = rssResponse(xml, request({}), changed);
    assert.equal(response.headers.get("content-encoding"), null);
    assert.equal(await response.text(), xml);
  });

  test("helpers read Accept-Encoding, If-None-Match and If-Modified-Since as HTTP does", () => {
    assert.equal(acceptsGzip("gzip"), true);
    assert.equal(acceptsGzip("GZIP;q=0.5"), true);
    assert.equal(acceptsGzip("gzip;q=0"), false);
    assert.equal(acceptsGzip("br"), false);
    assert.equal(acceptsGzip("*"), true);
    assert.equal(acceptsGzip(null), false);
    assert.equal(matchesEtag('"a", W/"b"', '"b"'), true);
    assert.equal(matchesEtag("*", '"b"'), true);
    assert.equal(matchesEtag('"c"', '"b"'), false);
    assert.equal(notModifiedSince("Tue, 24 Nov 2026 09:30:00 GMT", new Date("2026-11-24T09:30:00.400Z")), true);
    assert.equal(notModifiedSince("not a date", changed), false);
  });
});
