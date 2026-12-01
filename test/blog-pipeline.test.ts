/**
 * Blog document processing on the committed fixtures (test/fixtures/blog): document selection, the
 * v1 fallback, redirects, image variants and hero crops, the post-count floor, asset content
 * checks, the missing-configuration failure and JSON-LD escaping.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkAssetContent, sha256Hex } from "../src/lib/blog-assets.ts";
import { parseLegacyTimestamp, processDocument, processDocuments } from "../src/lib/blog-normalize.ts";
import type { AssetRef } from "../src/lib/blog-normalize.ts";
import type { ImageVariant } from "../src/lib/blog-types.ts";
import {
  BlogDataError,
  checkPostCount,
  DEFAULT_MAX_POSTS,
  describePostCountFailure,
  newestFirst,
  readBlogConfig,
  readFixtureDocuments,
  readMaxPosts,
} from "../src/lib/blog-sync.ts";
import { serializeJsonLd } from "../src/lib/structuredData.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixturesDir = path.join(root, "test", "fixtures", "blog");
const NOW = new Date("2026-11-26T20:00:00Z");
const documents = JSON.parse(fs.readFileSync(path.join(fixturesDir, "documents.json"), "utf8")) as Array<Record<string, unknown>>;
const byId = (id: string) => structuredClone(documents.find((doc) => doc.id === id) as Record<string, unknown>);

describe("document selection", () => {
  const { renderable, redirects } = readFixtureDocuments(fixturesDir, NOW);
  const result = processDocuments(renderable, redirects, NOW);

  test("renders published v2 and legacy posts, newest first, and nothing else", () => {
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.warnings, []);
    assert.deepEqual(
      result.posts.map((post) => post.slug),
      [
        "code-blocks-callouts-and-tables",
        "least-privilege-tool-calls-for-ai-agents",
        "evidence-before-an-agent-goes-live",
        "legacy-azure-policy-notes",
      ]
    );
    assert.deepEqual(result.counts, { v2: 3, legacy: 1, redirects: 1, skipped: 1 });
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

describe("image variants and hero crops", () => {
  // The fixture post's assets are what Blog Writer publishes for an illustrated post: the hero's
  // 1536x1024 master with 640, 960 and 1200 px variants and its 16x9, 4x3 and 1x1 centre crops, and
  // a body image's 1024x1024 master with 480 and 768 px variants, each named
  // <kind>-<16 hex of its SHA-256>[-<rendition>].webp.
  const SLUG = "evidence-before-an-agent-goes-live";
  const media = (file: string) => `/blog-media/${SLUG}/${file}`;
  type Asset = Record<string, unknown>;
  const RENDITION_FILE = /\/(hero|img)-[0-9a-f]{16}(?:-([^.]+))?\.webp$/u;
  /** The asset Blog Writer names <kind>-<sha>[-<rendition>].webp: ("hero"), ("hero", "w640"), ("hero", "1x1"), ("img"). */
  const assetOf = (doc: Record<string, unknown>, kind: "hero" | "img", rendition?: string) =>
    (doc.assets as Asset[]).find((asset) => {
      const match = RENDITION_FILE.exec(String(asset.path));
      return match?.[1] === kind && match[2] === rendition;
    }) as Asset;
  const fixture = byId(SLUG);
  const hero = (fixture.heroImage as { url: string }).url;
  const image = String(assetOf(fixture, "img").path);

  test("each master's width variants are its srcset candidates, narrowest first, the master last", () => {
    const { post, errors, warnings } = processDocument(byId(SLUG), NOW);
    assert.deepEqual([errors, warnings], [[], []]);
    const imageVariants = post?.imageVariants;
    assert.ok(imageVariants);
    assert.deepEqual([...imageVariants.keys()], [hero, image]);
    for (const [master, widths] of [
      [hero, [640, 960, 1200, 1536]],
      [image, [480, 768, 1024]],
    ] as const) {
      const variants: ImageVariant[] = imageVariants.get(master) ?? [];
      assert.deepEqual(variants.map((variant) => variant.width), widths);
      assert.equal(variants.at(-1)?.url, master);
    }
    // Crops are never candidates.
    assert.ok([...imageVariants.values()].flat().every((variant) => !/-(?:16x9|4x3|1x1)\.webp$/u.test(variant.url)));
  });

  test("the hero's crops are listed 16x9, 4x3, 1x1, whatever the order of assets, and Blog Writer's sizes warn of nothing", () => {
    const doc = byId(SLUG);
    doc.assets = [...(doc.assets as Asset[])].reverse();
    const { post, warnings } = processDocument(doc, NOW);
    assert.deepEqual(
      post?.heroCrops?.map((crop) => [crop.crop, crop.width, crop.height]),
      [
        ["16x9", 1536, 864],
        ["4x3", 1365, 1024],
        ["1x1", 1024, 1024],
      ]
    );
    // The 1x1 is 1024 px wide (Blog Writer never upscales the master's 1024 px height): far above
    // Google's 50,000 pixels, and the 1200 px Discover asks for concern the 16x9 crop alone.
    assert.deepEqual(warnings, []);
    // Posts without them have neither.
    const plain = processDocument(byId("least-privilege-tool-calls-for-ai-agents"), NOW).post;
    assert.deepEqual([plain?.imageVariants, plain?.heroCrops], [undefined, undefined]);
  });

  test("a variant of an asset the document does not list is a contract violation", () => {
    for (const variantOf of [media("hero-0000000000000000.webp"), "itself"]) {
      const doc = byId(SLUG);
      const variant = assetOf(doc, "hero", "w640");
      variant.variantOf = variantOf === "itself" ? variant.path : variantOf;
      const result = processDocument(doc, NOW);
      assert.equal(result.post, undefined);
      assert.match(result.errors.join("\n"), /hero-[0-9a-f]{16}-w640\.webp" has variantOf .*which is not another of its assets/u);
    }
  });

  test("a crop under Google's 50,000 pixels, or a 16x9 crop narrower than 1200 px, still renders and is still listed, with a warning", () => {
    const doc = byId(SLUG);
    Object.assign(assetOf(doc, "hero", "16x9"), { width: 1024, height: 576 });
    Object.assign(assetOf(doc, "hero", "1x1"), { width: 200, height: 200 });
    const result = processDocument(doc, NOW);
    assert.equal(result.outcome, "v2");
    assert.deepEqual(result.errors, []);
    assert.equal(result.warnings.length, 2);
    assert.match(result.warnings[0], /the 16x9 hero crop "[^"]+-16x9\.webp" is 1024 px wide; Google Discover asks for at least 1200 px/u);
    assert.match(result.warnings[1], /the 1x1 hero crop "[^"]+-1x1\.webp" is 200x200, under the 50000 pixels Google asks of article images/u);
    assert.deepEqual(result.post?.heroCrops?.map((crop) => crop.width), [1024, 1365, 200]);
    // Logged as a warning by the loader, once per processed version.
    assert.deepEqual(processDocuments([doc], [], NOW).warnings, result.warnings);

    // At the floors: nothing to fix.
    const floors = byId(SLUG);
    Object.assign(assetOf(floors, "hero", "16x9"), { width: 1200, height: 675 });
    Object.assign(assetOf(floors, "hero", "1x1"), { width: 224, height: 224 });
    assert.deepEqual(processDocument(floors, NOW).warnings, []);
  });

  test("a crop of another asset is not used, with a warning", () => {
    const doc = byId(SLUG);
    assetOf(doc, "hero", "16x9").variantOf = image;
    const result = processDocument(doc, NOW);
    assert.deepEqual(result.post?.heroCrops?.map((crop) => crop.crop), ["4x3", "1x1"]);
    assert.match(result.warnings.join("\n"), /hero-[0-9a-f]{16}-16x9\.webp" is not a crop of heroImage\.url/u);
  });

  test("the master's width: its asset entry, else the hero image's, else its <img>'s; without one, no srcset", () => {
    const doc = byId(SLUG);
    for (const master of [assetOf(doc, "hero"), assetOf(doc, "img")]) {
      delete master.width;
      delete master.height;
    }
    const { post } = processDocument(doc, NOW);
    assert.deepEqual(post?.imageVariants?.get(hero)?.at(-1), { url: hero, width: 1536 });
    assert.deepEqual(post?.imageVariants?.get(image)?.at(-1), { url: image, width: 1024 });

    doc.htmlContent = String(doc.htmlContent).replace(/(img-[0-9a-f]{16}\.webp"[^>]*) width="1024" height="1024"/u, "$1");
    const result = processDocument(doc, NOW);
    assert.equal(result.outcome, "v2");
    assert.equal(result.post?.imageVariants?.has(image), false);
    assert.match(result.warnings.join("\n"), /the width of "[^"]*img-[0-9a-f]{16}\.webp" is not known/u);
  });

  test("the contract: a variant carries its size, a crop its variantOf as well, and a crop is one of three shapes", () => {
    const withoutVariantOf = byId(SLUG);
    delete assetOf(withoutVariantOf, "hero", "16x9").variantOf;
    assert.match(processDocument(withoutVariantOf, NOW).errors.join("\n"), /when property crop is present/u);
    const withoutWidth = byId(SLUG);
    delete assetOf(withoutWidth, "hero", "w640").width;
    assert.match(processDocument(withoutWidth, NOW).errors.join("\n"), /when property variantOf is present/u);
    const otherShape = byId(SLUG);
    assetOf(otherShape, "hero", "4x3").crop = "3x2";
    assert.match(processDocument(otherShape, NOW).errors.join("\n"), /\/crop must be equal to one of the allowed values/u);
  });
});

describe("post-count floor", () => {
  test("fails below max(1, 50% of the previous load)", () => {
    const previous = { count: 50, slugs: Array.from({ length: 50 }, (_, i) => `post-${i}`) };
    assert.equal(checkPostCount(previous, previous.slugs.slice(0, 25)).ok, true);
    const drop = checkPostCount(previous, previous.slugs.slice(0, 24));
    assert.equal(drop.ok, false);
    assert.equal(drop.minimum, 25);
    assert.equal(drop.missing.length, 26);
    assert.match(describePostCountFailure("published-blogs", drop), /ALLOW_POST_DROP=1/u);
    assert.equal(checkPostCount({ count: 3, slugs: [] }, ["a"]).ok, false); // needs 2 (1.5 rounded up)
  });

  test("an empty result always fails, even without a previous load", () => {
    assert.equal(checkPostCount(undefined, []).ok, false);
    assert.equal(checkPostCount(undefined, ["a"]).ok, true);
  });
});

describe("configuration", () => {
  test("missing Cosmos/Blob configuration fails loudly, listing every variable", () => {
    assert.throws(
      () => readBlogConfig({}),
      (error: unknown) =>
        error instanceof BlogDataError &&
        ["COSMOS_ENDPOINT", "COSMOS_DATABASE", "BLOB_ENDPOINT", "BLOG_SOURCE=fixtures"].every((name) => error.message.includes(name))
    );
  });

  test("defaults the container names and reads the escape hatch", () => {
    const config = readBlogConfig({
      COSMOS_ENDPOINT: "https://example.documents.azure.com:443/",
      COSMOS_DATABASE: "blog-writer",
      BLOB_ENDPOINT: "https://example.blob.core.windows.net/",
      ALLOW_POST_DROP: "1",
    });
    assert.equal(config.source, "cosmos");
    assert.equal(config.allowPostDrop, true);
    assert.equal(config.maxPosts, DEFAULT_MAX_POSTS);
    if (config.source === "cosmos") {
      assert.equal(config.cosmos.container, "published-blogs");
      assert.equal(config.blob.container, "published");
    }
  });

  test("fixtures come from test/fixtures/blog unless BLOG_FIXTURES_DIR says otherwise", () => {
    const config = readBlogConfig({ BLOG_SOURCE: "fixtures" }, root);
    assert.equal(config.source === "fixtures" && config.fixturesDir, fixturesDir);
    const elsewhere = readBlogConfig({ BLOG_SOURCE: "fixtures", BLOG_FIXTURES_DIR: "/srv/fixtures" }, root);
    assert.equal(elsewhere.source === "fixtures" && elsewhere.fixturesDir, "/srv/fixtures");
    assert.throws(() => readBlogConfig({ BLOG_SOURCE: "snapshot" }), BlogDataError);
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
    assert.throws(() => readMaxPosts({ BLOG_MAX_POSTS: "-1" }), BlogDataError);
    assert.throws(() => readMaxPosts({ BLOG_MAX_POSTS: "many" }), BlogDataError);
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
