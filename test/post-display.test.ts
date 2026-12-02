/**
 * Display decisions for posts (src/lib/post-display.ts): which heroes are only title cards, their
 * srcsets, which posts are related, and the table wrapper.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  displayHero,
  isTitleCard,
  prepareScrollers,
  relatedPosts,
  srcSetOf,
  toLatestWritingPost,
} from "../src/lib/post-display.ts";

const og = { url: "/blog-media/a-post/og-9cf75274ace89cc4.png", width: 1200, height: 630 };

describe("title cards", () => {
  test("a hero that is the post's Open Graph PNG is a title card", () => {
    assert.equal(isTitleCard({ heroImage: { ...og, alt: "Title card" }, ogImage: og }), true);
  });

  test("an og-<sha>.png hero is a title card even without an ogImage", () => {
    assert.equal(
      isTitleCard({ heroImage: { url: "/blog-media/b/og-4be9073a2cb61d7a.png", alt: "", width: 1200, height: 630 } }),
      true,
    );
  });

  test("a generated hero image is shown", () => {
    const hero = { url: "/blog-media/a-post/hero-af7f7505ae3bcb05.webp", alt: "A gate", width: 1536, height: 1024 };
    assert.equal(isTitleCard({ heroImage: hero, ogImage: og }), false);
    assert.deepEqual(displayHero({ heroImage: hero, ogImage: og }), hero);
    assert.equal(displayHero({ heroImage: { ...og, alt: "" }, ogImage: og }), undefined);
  });

  test("the home page gets no hero for a title-card post", () => {
    const post = {
      id: "x",
      slug: "x",
      title: "X",
      excerpt: "E",
      publishedAt: "2026-11-01T00:00:00Z",
      schemaVersion: 2 as const,
      type: "article" as const,
      tags: ["a"],
      heroImage: { ...og, alt: "Title card" },
      ogImage: og,
    };
    assert.equal(toLatestWritingPost(post).heroImage, undefined);
  });
});

describe("hero srcsets", () => {
  // Blog Writer's hero: a 1536 px master with variants 640, 960 and 1200 px wide.
  const hero = { url: "/blog-media/a-post/hero-af7f7505ae3b0c1d.webp", alt: "A gate", width: 1536, height: 1024 };
  const variants = [
    { url: "/blog-media/a-post/hero-0123456789abcdef-w640.webp", width: 640 },
    { url: "/blog-media/a-post/hero-1123456789abcdef-w960.webp", width: 960 },
    { url: "/blog-media/a-post/hero-2123456789abcdef-w1200.webp", width: 1200 },
    { url: hero.url, width: 1536 },
  ];

  test("a srcset lists the renditions narrowest first, with their widths", () => {
    assert.equal(
      srcSetOf(variants),
      "/blog-media/a-post/hero-0123456789abcdef-w640.webp 640w, /blog-media/a-post/hero-1123456789abcdef-w960.webp 960w, " +
        "/blog-media/a-post/hero-2123456789abcdef-w1200.webp 1200w, /blog-media/a-post/hero-af7f7505ae3b0c1d.webp 1536w",
    );
    // Nothing to choose from: no srcset.
    assert.equal(srcSetOf(undefined), undefined);
    assert.equal(srcSetOf([{ url: hero.url, width: 1536 }]), undefined);
  });

  test("a card carries its hero's renditions; a title card has none", () => {
    const post = {
      id: "a-post",
      slug: "a-post",
      title: "A post",
      excerpt: "E",
      publishedAt: "2026-11-01T00:00:00Z",
      schemaVersion: 2 as const,
      type: "article" as const,
      tags: [],
      heroImage: hero,
      ogImage: og,
      imageVariants: new Map([[hero.url, variants]]),
    };
    assert.deepEqual(toLatestWritingPost(post).heroVariants, variants);
    assert.equal(toLatestWritingPost({ ...post, heroImage: { ...og, alt: "Title card" } }).heroVariants, undefined);
    assert.equal(toLatestWritingPost({ ...post, imageVariants: undefined }).heroVariants, undefined);
  });
});

describe("related posts", () => {
  const post = { slug: "current", tags: ["entra-agent-id", "mcp"], pillar: "identity", category: "Identity" };
  const candidates = [
    { slug: "current", tags: ["mcp"], pillar: "identity", category: "Identity", publishedAt: "2026-11-20T00:00:00Z" },
    {
      slug: "same-pillar-new",
      tags: ["azure"],
      pillar: "identity",
      category: "Identity",
      publishedAt: "2026-11-25T00:00:00Z",
    },
    {
      slug: "shared-tag-old",
      tags: ["mcp", "agents"],
      pillar: "agents",
      category: "Agents",
      publishedAt: "2026-09-01T00:00:00Z",
    },
    {
      slug: "nothing-shared",
      tags: ["surface"],
      pillar: "agents",
      category: "Agents",
      publishedAt: "2026-11-26T00:00:00Z",
    },
    {
      slug: "both",
      tags: ["entra-agent-id"],
      pillar: "identity",
      category: "Identity",
      publishedAt: "2026-08-01T00:00:00Z",
    },
  ];

  test("ranks shared tags over a shared pillar, excludes the post itself and unrelated posts", () => {
    assert.deepEqual(
      relatedPosts(post, candidates).map((p) => p.slug),
      ["both", "shared-tag-old", "same-pillar-new"],
    );
  });

  test("respects the limit", () => {
    assert.equal(relatedPosts(post, candidates, 1).length, 1);
  });
});

test("tables and code blocks become keyboard-scrollable, named regions", () => {
  assert.equal(
    prepareScrollers("<p>a</p><table><tr><td>1</td></tr></table><table><tr><td>2</td></tr></table>"),
    '<p>a</p><div class="table-scroll" tabindex="0" role="region" aria-label="Table 1"><table><tr><td>1</td></tr></table></div>' +
      '<div class="table-scroll" tabindex="0" role="region" aria-label="Table 2"><table><tr><td>2</td></tr></table></div>',
  );
  assert.equal(
    prepareScrollers('<pre class="highlight"><code>x</code></pre><p>b</p><pre><code>y</code></pre>'),
    '<pre tabindex="0" role="region" aria-label="Code sample 1" class="highlight"><code>x</code></pre><p>b</p>' +
      '<pre tabindex="0" role="region" aria-label="Code sample 2"><code>y</code></pre>',
  );
});

test("what is in a region already stays as it is: article-html.ts's regions, and a second pass", () => {
  const named =
    '<h2 id="r">Results &gt; Q4</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Table: Results > Q4"><table><caption class="sr-only">Table: Results > Q4</caption><tr><td>1</td></tr></table></div>' +
    '<pre tabindex="0" role="region" aria-label="Code sample 1" class="highlight"><code>x</code></pre>';
  assert.equal(prepareScrollers(named), named);
  const once = prepareScrollers('<table><tr><td>1</td></tr></table><pre class="highlight"><code>x</code></pre>');
  assert.equal(prepareScrollers(once), once);
  assert.equal((once.match(/<div class="table-scroll"/gu) ?? []).length, 1);
});
