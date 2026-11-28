/**
 * The answers of pages removed on purpose (src/lib/gone.ts): 410 Gone, noindex. The proxy that
 * answers a retired post's address with `retiredPost` is checked on the built server
 * (test/standalone.smoke.mjs).
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { gone, retiredPost } from "../src/lib/gone.ts";

const request = (method: string) => new Request("https://jatinmadan.com/blog/withdrawn-post", { method });

describe("removed pages", () => {
  test("a page taken down for good is a plain-text 410, cached for an hour", async () => {
    const response = gone(request("GET"));
    assert.equal(response.status, 410);
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
    assert.equal(response.headers.get("cache-control"), "public, max-age=3600");
    assert.match(await response.text(), /^Gone/u);
  });

  test("a retired post is a 410 with a small noindex page that links /blog, never cached", async () => {
    const response = retiredPost(request("GET"));
    assert.equal(response.status, 410);
    assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
    assert.match(response.headers.get("cache-control") ?? "", /\bno-store\b/u);
    const html = await response.text();
    assert.match(html, /^<!doctype html>\n<html lang="en-US">/u);
    assert.match(html, /<meta name="robots" content="noindex">/u);
    assert.equal((html.match(/<h1[\s>]/gu) ?? []).length, 1);
    assert.match(html, /<a class="btn btn-primary" href="\/blog">Read the writing<\/a>/u);
    // Self-contained: nothing to fetch, nothing the CSP would block.
    assert.doesNotMatch(html, /<script|<link |src=|url\(/u);
  });

  test("HEAD gets the status and headers without a body", async () => {
    for (const answer of [gone, retiredPost]) {
      const response = answer(request("HEAD"));
      assert.equal(response.status, 410);
      assert.equal(response.body, null);
    }
  });
});
