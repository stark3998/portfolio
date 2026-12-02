/**
 * The answers of pages removed on purpose (src/lib/gone.ts): 410 Gone, noindex. A retired post's
 * page says so and offers the rest of the site: its sections, the closest topic hub, the newest
 * posts, the hubs and Ignite 2026. The proxy that answers a retired post's address with
 * `retiredPost` is checked on the built server (test/standalone.smoke.mjs).
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { RETIRED_POST_LATEST, gone, retiredPost, retiredPostPage } from "../src/lib/gone.ts";
import { TOPICS } from "../src/lib/topics.ts";

const request = (method: string) => new Request("https://jatinmadan.com/blog/withdrawn-post", { method });

const latest = [
  { slug: "newest-post", title: "Agents & tools: <the> newest", publishedAt: "2026-11-30T09:00:00Z" },
  { slug: "second-post", title: "Second", publishedAt: "2026-11-28T09:00:00Z" },
  { slug: "third-post", title: "Third", publishedAt: "2026-11-27T09:00:00Z" },
  { slug: "fourth-post", title: "Fourth", publishedAt: "2026-11-26T09:00:00Z" },
];

/** The links of a section of the page, by its heading's id: [href, text]. */
function sectionLinks(html: string, id: string): string[][] {
  const section = html.match(new RegExp(`<section aria-labelledby="${id}">([\\s\\S]*?)</section>`, "u"))?.[1] ?? "";
  return [...section.matchAll(/<a href="([^"]+)">([^<]*)<\/a>/gu)].map(([, href, text]) => [href, text]);
}

describe("removed pages", () => {
  test("a page taken down for good is a plain-text 410, cached for an hour", async () => {
    const response = gone(request("GET"));
    assert.equal(response.status, 410);
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
    assert.equal(response.headers.get("cache-control"), "public, max-age=3600");
    assert.match(await response.text(), /^Gone/u);
  });

  test("a retired post is a 410 with a noindex page that links /blog, never cached", async () => {
    const response = retiredPost(request("GET"));
    assert.equal(response.status, 410);
    assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
    assert.match(response.headers.get("cache-control") ?? "", /\bno-store\b/u);
    const html = await response.text();
    assert.match(html, /^<!doctype html>\n<html lang="en-US">/u);
    assert.match(html, /<meta name="robots" content="noindex">/u);
    assert.equal((html.match(/<h1[\s>]/gu) ?? []).length, 1);
    assert.match(html, /<h1>This article was retired<\/h1>/u);
    assert.match(html, /<a class="btn btn-primary" href="\/blog">Read the writing<\/a>/u);
    // Self-contained: nothing to fetch, nothing the CSP would block.
    assert.doesNotMatch(html, /<script|<link |src=|url\(/u);
  });

  test("the page of a retired post is no dead end: the site's sections, the hubs and Ignite 2026", () => {
    const html = retiredPostPage();
    const nav = html.match(/<nav aria-label="Primary">([\s\S]*?)<\/nav>/u)?.[1] ?? "";
    assert.deepEqual(
      [...nav.matchAll(/<a href="([^"]+)">/gu)].map((match) => match[1]),
      ["/work", "/blog", "/ignite-2026", "/about", "/contact"],
    );
    assert.match(html, /<header><div class="wrap bar"><a class="brand" href="\/">Jatin Madan<\/a>/u);
    assert.deepEqual(sectionLinks(html, "topics-title"), [
      ...TOPICS.map((hub) => [`/topics/${hub.id}`, hub.name]),
      ["/ignite-2026", "Ignite 2026"],
    ]);
    // Without posts to list, no empty "Latest writing".
    assert.doesNotMatch(html, /latest-title/u);
    // Lists keep their role in Safari, which drops it from lists drawn without bullets.
    assert.equal((html.match(/<ul class="list" role="list">/gu) ?? []).length, 1);
  });

  test("it lists the newest posts, escaped, with their dates", () => {
    const html = retiredPostPage({ slug: "withdrawn-post", latest });
    assert.deepEqual(sectionLinks(html, "latest-title"), [
      ["/blog/newest-post", "Agents &amp; tools: &lt;the&gt; newest"],
      ["/blog/second-post", "Second"],
      ["/blog/third-post", "Third"],
    ]);
    assert.equal(RETIRED_POST_LATEST, 3);
    assert.match(html, /<time datetime="2026-11-30T09:00:00Z">Nov 30, 2026<\/time>/u);
    assert.doesNotMatch(html, /<the>|fourth-post/u);
  });

  test("a slug whose words match a topic hub leads to that hub", () => {
    const html = retiredPostPage({ slug: "entra-conditional-access-for-agents", latest });
    assert.match(
      html,
      /<p class="actions"><a class="btn btn-primary" href="\/topics\/identity">More on identity<\/a><a class="btn" href="\/blog">All writing<\/a><\/p>/u,
    );
    // No match: the writing, and home.
    assert.match(retiredPostPage({ slug: "withdrawn-post" }), /<a class="btn btn-primary" href="\/blog">Read the writing<\/a><a class="btn" href="\/">Home<\/a>/u);
  });

  test("HEAD gets the status and headers without a body", async () => {
    for (const answer of [gone, retiredPost]) {
      const response = answer(request("HEAD"));
      assert.equal(response.status, 410);
      assert.equal(response.body, null);
    }
  });
});
