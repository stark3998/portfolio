/**
 * The blog build step on the committed fixtures (test/fixtures/blog): document selection, the v1
 * fallback, redirects, the post-count floor, asset integrity, the missing-configuration failure and
 * JSON-LD escaping.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  AssetIntegrityError,
  checkAssetContent,
  directoryBlobReader,
  sha256Hex,
  syncAssets,
} from "../src/lib/blog-assets.ts";
import { checkPostCount, describePostCountFailure } from "../src/lib/blog-manifest.ts";
import { parseLegacyTimestamp, processDocuments } from "../src/lib/blog-normalize.ts";
import type { AssetRef } from "../src/lib/blog-normalize.ts";
import {
  BlogBuildError,
  DEFAULT_MAX_POSTS,
  newestFirst,
  readBlogBuildConfig,
  readFixtureDocuments,
  readMaxPosts,
  syncBlog,
} from "../src/lib/blog-sync.ts";
import { serializeJsonLd } from "../src/lib/structuredData.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixturesDir = path.join(root, "test", "fixtures", "blog");
const NOW = new Date("2026-11-26T20:00:00Z");
const documents = JSON.parse(fs.readFileSync(path.join(fixturesDir, "documents.json"), "utf8")) as Array<Record<string, unknown>>;
const byId = (id: string) => structuredClone(documents.find((doc) => doc.id === id) as Record<string, unknown>);
const quiet = { info: () => {}, warn: () => {} };

describe("document selection", () => {
  const { renderable, redirects } = readFixtureDocuments(root, NOW);
  const result = processDocuments(renderable, redirects, NOW);

  test("renders published v2 and legacy posts, newest first, and nothing else", () => {
    assert.deepEqual(result.errors, []);
    assert.deepEqual(
      result.posts.map((post) => post.slug),
      ["code-blocks-callouts-and-tables", "least-privilege-tool-calls-for-ai-agents", "legacy-azure-policy-notes"]
    );
    assert.deepEqual(result.counts, { v2: 2, legacy: 1, redirects: 1, skipped: 1 });
  });

  test("future-dated and unpublished documents never render", () => {
    const slugs = result.posts.map((post) => post.slug);
    assert.ok(!slugs.includes("scheduled-for-next-year"));
    assert.ok(!slugs.includes("withdrawn-post"));
    // Even if a query returned them, the reader skips them.
    const leaked = processDocuments([byId("scheduled-for-next-year"), byId("withdrawn-post")], [], NOW);
    assert.deepEqual(leaked.posts, []);
    assert.equal(leaked.counts.skipped, 2);
  });

  test("redirect stubs become redirects only when the target renders", () => {
    assert.deepEqual(result.redirects, [
      {
        slug: "agent-least-privilege-field-guide",
        redirectTo: "least-privilege-tool-calls-for-ai-agents",
        updatedAt: "2026-11-22T08:00:00Z",
      },
    ]);
    assert.ok(result.notices.some((notice) => notice.includes('"retired-draft"') && notice.includes("404")));
  });

  test("v2 fields are read; legacy documents fall back to v1 fields", () => {
    const v2 = result.posts.find((post) => post.slug === "least-privilege-tool-calls-for-ai-agents");
    assert.ok(v2);
    assert.equal(v2.schemaVersion, 2);
    assert.equal(v2.category, "Agents");
    assert.equal(v2.series?.part, 2);
    assert.equal(v2.toc.length, 10);
    assert.equal(v2.citations.length, 6);
    assert.equal(v2.corrections.length, 1);
    assert.ok(v2.ogImage?.url.endsWith(".png"));
    assert.equal(result.assets.filter((asset) => asset.slug === v2.slug).length, 3);

    const legacy = result.posts.find((post) => post.slug === "legacy-azure-policy-notes");
    assert.ok(legacy);
    assert.equal(legacy.schemaVersion, 1);
    assert.equal(legacy.publishedAt, "2026-08-17T10:00:00Z");
    assert.equal(legacy.sourceUrl, undefined);
    assert.deepEqual(
      legacy.toc.map((entry) => entry.id),
      ["start-with-audit", "exemptions", "exemptions-1"]
    );
    for (const gone of ["frontmatter", "<script", "/api/images", "javascript:", "<h1"]) {
      assert.ok(!legacy.htmlContent.includes(gone), `${gone} left in legacy HTML`);
    }
    assert.ok(legacy.htmlContent.includes('<pre class="highlight"><code class="language-bash">'));
  });

  test("a contract violation is an error, not a silent skip", () => {
    const broken = byId("least-privilege-tool-calls-for-ai-agents");
    broken.title = "<script>alert(1)</script>";
    broken.unexpected = true;
    const result = processDocuments([broken], [], NOW);
    assert.equal(result.posts.length, 0);
    assert.ok(result.errors.some((error) => error.includes("/title")));
    assert.ok(result.errors.some((error) => error.includes('additionalProperty="unexpected"')), result.errors.join("\n"));
  });

  test("media outside assets is an error", () => {
    const doc = byId("code-blocks-callouts-and-tables");
    doc.assets = (doc.assets as unknown[]).slice(0, 2); // drop the callout diagram
    const result = processDocuments([doc], [], NOW);
    assert.ok(result.errors.some((error) => error.includes("not in assets")), result.errors.join("\n"));
  });

  test("legacy timestamps normalize to the contract form", () => {
    assert.equal(parseLegacyTimestamp("2025-03-01T12:34:56.123456+00:00"), "2025-03-01T12:34:56Z");
    assert.equal(parseLegacyTimestamp("2025-03-01T12:34:56"), "2025-03-01T12:34:56Z");
    assert.equal(parseLegacyTimestamp("not a date"), undefined);
  });
});

describe("post-count floor", () => {
  test("fails below max(1, 50% of the previous count)", () => {
    const previous = { count: 50, slugs: Array.from({ length: 50 }, (_, i) => `post-${i}`) };
    assert.equal(checkPostCount(previous, previous.slugs.slice(0, 25)).ok, true);
    const drop = checkPostCount(previous, previous.slugs.slice(0, 24));
    assert.equal(drop.ok, false);
    assert.equal(drop.minimum, 25);
    assert.equal(drop.missing.length, 26);
    assert.match(describePostCountFailure("published-blogs", drop), /ALLOW_POST_DROP=1/u);
    assert.equal(checkPostCount({ count: 3, slugs: [] }, ["a"]).ok, false); // needs 2 (1.5 rounded up)
  });

  test("an empty result always fails, even without a previous count", () => {
    assert.equal(checkPostCount(undefined, []).ok, false);
    assert.equal(checkPostCount(undefined, ["a"]).ok, true);
  });
});

describe("configuration", () => {
  test("missing Cosmos/Blob configuration fails loudly, listing every variable", () => {
    assert.throws(
      () => readBlogBuildConfig({}),
      (error: unknown) =>
        error instanceof BlogBuildError &&
        ["COSMOS_ENDPOINT", "COSMOS_DATABASE", "BLOB_ENDPOINT", "BLOG_SOURCE=fixtures"].every((name) => error.message.includes(name))
    );
  });

  test("defaults the container names and reads the escape hatch", () => {
    const config = readBlogBuildConfig({
      COSMOS_ENDPOINT: "https://example.documents.azure.com:443/",
      COSMOS_DATABASE: "blog-writer",
      BLOB_ENDPOINT: "https://example.blob.core.windows.net/",
      ALLOW_POST_DROP: "1",
    });
    assert.equal(config.source, "cosmos");
    assert.equal(config.allowPostDrop, true);
    if (config.source === "cosmos") {
      assert.equal(config.cosmos.container, "published-blogs");
      assert.equal(config.blob.container, "published");
    }
  });
});

describe("assets", () => {
  const asset = (blob: string, sha256: string, isOgImage = false): AssetRef => ({
    slug: blob.split("/")[0],
    path: `/blog-media/${blob}`,
    blob,
    sha256,
    isOgImage,
  });

  test("copies verified files and fails on a sha256 mismatch", async () => {
    const publicDir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-assets-"));
    try {
      const reader = directoryBlobReader(path.join(fixturesDir, "blobs"));
      const { assets } = processDocuments(readFixtureDocuments(root, NOW).renderable, [], NOW);
      const first = await syncAssets(assets, reader, publicDir);
      assert.equal(first.downloaded, assets.length);
      const again = await syncAssets(assets, reader, publicDir);
      assert.equal(again.reused, assets.length);

      const tampered = { ...assets[0], sha256: "0".repeat(64) };
      fs.rmSync(path.join(publicDir, "blog-media"), { recursive: true });
      await assert.rejects(syncAssets([tampered], reader, publicDir), AssetIntegrityError);
    } finally {
      fs.rmSync(publicDir, { recursive: true, force: true });
    }
  });

  test("rejects active SVG content, non-images and an ogImage that is not 1200x630", () => {
    const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`);
    const check = (bytes: Buffer, name = "x/a.svg", og = false) => checkAssetContent(asset(name, sha256Hex(bytes), og), bytes);
    assert.deepEqual(check(svg('<path d="M0 0" marker-end="url(#arrow)"/>')), []);
    assert.notDeepEqual(check(svg("<script>alert(1)</script>")), []);
    assert.notDeepEqual(check(svg('<rect onload="alert(1)"/>')), []);
    assert.notDeepEqual(check(svg("<foreignObject><p>x</p></foreignObject>")), []);
    assert.notDeepEqual(check(svg('<image href="https://evil.example/x.png"/>')), []);
    assert.notDeepEqual(check(svg('<set attributeName="href" to="javascript:alert(1)"/>')), []);
    assert.notDeepEqual(check(Buffer.from("<html>not a png</html>"), "x/a.png"), []);
    const og = fs.readFileSync(path.join(fixturesDir, "blobs", "least-privilege-tool-calls-for-ai-agents", fs.readdirSync(path.join(fixturesDir, "blobs", "least-privilege-tool-calls-for-ai-agents")).find((f) => f.startsWith("og-")) as string));
    assert.deepEqual(check(og, "x/og.png", true), []);
    const hero = fs.readFileSync(path.join(fixturesDir, "blobs", "least-privilege-tool-calls-for-ai-agents", fs.readdirSync(path.join(fixturesDir, "blobs", "least-privilege-tool-calls-for-ai-agents")).find((f) => f.startsWith("hero-")) as string));
    assert.notDeepEqual(check(hero, "x/og.png", true), []);
  });
});

describe("fixture build", () => {
  test("syncBlog writes a snapshot and never touches the manifest", async () => {
    const workdir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-sync-"));
    try {
      fs.mkdirSync(path.join(workdir, "test"), { recursive: true });
      fs.cpSync(fixturesDir, path.join(workdir, "test", "fixtures", "blog"), { recursive: true });
      const result = await syncBlog({ root: workdir, env: { BLOG_SOURCE: "fixtures" }, log: quiet, now: NOW });
      assert.equal(result.manifest.state, "skipped");
      assert.equal(result.snapshot.posts.length, 3);
      assert.ok(fs.existsSync(path.join(workdir, ".blog-build", "snapshot.json")));
      assert.ok(!fs.existsSync(path.join(workdir, "content", "blog-manifest.json")));
      assert.equal(fs.readdirSync(path.join(workdir, "public", "blog-media")).length, 2);
    } finally {
      fs.rmSync(workdir, { recursive: true, force: true });
    }
  });
});

describe("JSON-LD", () => {
  test("escapes < so document text cannot close the script element", () => {
    const text = serializeJsonLd({ headline: "</script><script>alert(1)</script>" });
    assert.ok(!text.includes("<"));
    assert.deepEqual(JSON.parse(text), { headline: "</script><script>alert(1)</script>" });
  });
});

describe("BLOG_MAX_POSTS", () => {
  test("defaults to the 50 newest posts and accepts 0 for all", () => {
    assert.equal(readMaxPosts({}), DEFAULT_MAX_POSTS);
    assert.equal(readMaxPosts({ BLOG_MAX_POSTS: "0" }), 0);
    assert.equal(readMaxPosts({ BLOG_MAX_POSTS: " 120 " }), 120);
    assert.throws(() => readMaxPosts({ BLOG_MAX_POSTS: "-1" }), BlogBuildError);
    assert.throws(() => readMaxPosts({ BLOG_MAX_POSTS: "many" }), BlogBuildError);
  });

  test("orders by publishedAt, newest first", () => {
    const docs = [
      { slug: "old", publishedAt: "2026-01-01T00:00:00.000000Z" },
      { slug: "new", publishedAt: "2026-11-28T00:00:00.000000Z" },
      { slug: "mid", publishedAt: "2026-06-01T00:00:00.000000Z" },
    ];
    assert.deepEqual(newestFirst(docs).map((doc) => doc.slug), ["new", "mid", "old"]);
  });
});
