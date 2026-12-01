/**
 * /blog-media/<slug>/<file> (src/lib/blog-media.ts) on the committed fixtures: only listed assets,
 * the security headers, the integrity checks and the gzipped SVGs kept in memory.
 */
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { directoryBlobReader } from "../src/lib/blog-assets.ts";
import type { BlobReader } from "../src/lib/blog-assets.ts";
import { GZIP_CACHE_BYTES, GzipCache, MEDIA_CACHE_CONTROL, mediaSitePath, serveMedia, verifyingStream } from "../src/lib/blog-media.ts";
import type { MediaDependencies, MediaRequest } from "../src/lib/blog-media.ts";
import { processDocuments } from "../src/lib/blog-normalize.ts";
import type { AssetRef } from "../src/lib/blog-normalize.ts";
import { readFixtureDocuments } from "../src/lib/blog-sync.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixturesDir = path.join(root, "test", "fixtures", "blog");
const blobsDir = path.join(fixturesDir, "blobs");
const NOW = new Date("2026-11-26T20:00:00Z");
const { renderable } = readFixtureDocuments(fixturesDir, NOW);
const assets = new Map(processDocuments(renderable, [], NOW).assets.map((asset) => [asset.path, asset]));

const SLUG = "least-privilege-tool-calls-for-ai-agents";
const svgPath = [...assets.keys()].find((key) => key.startsWith(`/blog-media/${SLUG}/hero-`)) as string;
const pngPath = [...assets.keys()].find((key) => key.startsWith(`/blog-media/${SLUG}/og-`)) as string;
const segments = (sitePath: string) => sitePath.slice("/blog-media/".length).split("/");
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** Each call has a gzip cache of its own, unless one is given. */
function deps(overrides: Partial<MediaDependencies> = {}, lookup: Map<string, AssetRef> = assets) {
  const logged: string[] = [];
  return {
    logged,
    deps: {
      findAsset: async (sitePath: string) => lookup.get(sitePath) ?? null,
      reader: () => directoryBlobReader(blobsDir),
      log: { warn: (message: string) => logged.push(message), error: (message: string) => logged.push(message) },
      gzipCache: new GzipCache(GZIP_CACHE_BYTES),
      ...overrides,
    } satisfies MediaDependencies,
  };
}

function get(sitePath: string, extra: Partial<MediaRequest> = {}): MediaRequest {
  return { method: "GET", segments: segments(sitePath), ifNoneMatch: null, ...extra };
}

/** A fixture reader that counts the blobs it opens. */
function countingReader() {
  const fixtures = directoryBlobReader(blobsDir);
  const counter = { opened: 0 };
  const reader: BlobReader = {
    ...fixtures,
    open: (blobName, signal) => {
      counter.opened += 1;
      return fixtures.open(blobName, signal);
    },
  };
  return { reader, counter };
}

function assertSecurityHeaders(response: Response) {
  // An SVG opened directly runs nothing and loads nothing but the fonts embedded in it (data: URLs).
  assert.equal(
    response.headers.get("content-security-policy"),
    "default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox"
  );
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
}

describe("/blog-media", () => {
  test("serves an SVG listed in a post's assets, with immutable caching and a sandboxing CSP", async () => {
    const response = await serveMedia(get(svgPath), deps().deps);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/svg+xml");
    assert.equal(response.headers.get("cache-control"), MEDIA_CACHE_CONTROL);
    assertSecurityHeaders(response);
    const body = new Uint8Array(await response.arrayBuffer());
    assert.equal(sha256(body), assets.get(svgPath)?.sha256);
    assert.equal(response.headers.get("etag"), `"${assets.get(svgPath)?.sha256}"`);
    assert.equal(response.headers.get("vary"), "Accept-Encoding");
  });

  test("gzips an SVG for a client that takes gzip, as another representation (its own ETag)", async () => {
    const sha = assets.get(svgPath)?.sha256;
    const response = await serveMedia(get(svgPath, { acceptEncoding: "br, gzip;q=0.8" }), deps().deps);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-encoding"), "gzip");
    assert.equal(response.headers.get("etag"), `"${sha}-gz"`);
    const zipped = Buffer.from(await response.arrayBuffer());
    assert.equal(Number(response.headers.get("content-length")), zipped.byteLength);
    assert.equal(sha256(new Uint8Array(gunzipSync(zipped))), sha);
    const again = await serveMedia(get(svgPath, { acceptEncoding: "gzip", ifNoneMatch: `"${sha}-gz"` }), deps().deps);
    assert.equal(again.status, 304);
    // gzip;q=0 means no gzip; PNGs are never gzipped.
    assert.equal((await serveMedia(get(svgPath, { acceptEncoding: "gzip;q=0" }), deps().deps)).headers.get("content-encoding"), null);
    assert.equal((await serveMedia(get(pngPath, { acceptEncoding: "gzip" }), deps().deps)).headers.get("content-encoding"), null);
  });

  test("keeps a gzipped SVG in memory by its hash: the next gzip request reads no blob", async () => {
    const cache = new GzipCache(GZIP_CACHE_BYTES);
    const { reader, counter } = countingReader();
    const sha = assets.get(svgPath)?.sha256;
    const first = await serveMedia(get(svgPath, { acceptEncoding: "gzip" }), deps({ reader: () => reader, gzipCache: cache }).deps);
    const zipped = Buffer.from(await first.arrayBuffer());
    assert.equal(counter.opened, 1);
    assert.equal(cache.bytes, zipped.byteLength);

    const noBlob = { reader: () => assert.fail("no blob may be read") as never, gzipCache: cache };
    const second = await serveMedia(get(svgPath, { acceptEncoding: "gzip" }), deps(noBlob).deps);
    assert.equal(second.status, 200);
    assert.equal(second.headers.get("content-encoding"), "gzip");
    assert.equal(second.headers.get("etag"), `"${sha}-gz"`);
    assert.equal(second.headers.get("cache-control"), MEDIA_CACHE_CONTROL);
    assert.equal(Number(second.headers.get("content-length")), zipped.byteLength);
    assertSecurityHeaders(second);
    assert.deepEqual(Buffer.from(await second.arrayBuffer()), zipped);

    // Keyed by content: another post's copy of the same diagram is a hit as well.
    const diagrams = [...assets.values()].filter((asset) => asset.path.endsWith("diagram-056c58627408.svg"));
    assert.equal(diagrams.length, 2);
    await serveMedia(get(diagrams[0].path, { acceptEncoding: "gzip" }), deps({ reader: () => reader, gzipCache: cache }).deps);
    assert.equal(counter.opened, 2);
    const copy = await serveMedia(get(diagrams[1].path, { acceptEncoding: "gzip" }), deps(noBlob).deps);
    assert.equal(sha256(new Uint8Array(gunzipSync(Buffer.from(await copy.arrayBuffer())))), diagrams[1].sha256);

    // The plain bytes are read and checked on every request; a file that fails its checks is never kept.
    await serveMedia(get(svgPath), deps({ reader: () => reader, gzipCache: cache }).deps);
    assert.equal(counter.opened, 3);
    const held = cache.bytes;
    const tampered = new Map([[svgPath, { ...(assets.get(svgPath) as AssetRef), sha256: "0".repeat(64) }]]);
    const refused = await serveMedia(get(svgPath, { acceptEncoding: "gzip" }), deps({ gzipCache: cache }, tampered).deps);
    assert.equal(refused.status, 502);
    assert.equal(cache.bytes, held);
  });

  test("the gzip cache holds the most recently used bodies within its byte budget", () => {
    const cache = new GzipCache(10);
    const body = (bytes: number) => new Uint8Array(bytes);
    cache.set("a", body(4));
    cache.set("b", body(4));
    assert.ok(cache.get("a"), "a is now the most recently used");
    cache.set("c", body(4));
    assert.equal(cache.get("b"), undefined, "over the budget: the least recently used goes");
    assert.ok(cache.get("a") && cache.get("c"));
    assert.equal(cache.bytes, 8);
    cache.set("d", body(11));
    assert.equal(cache.get("d"), undefined, "larger than the budget: not kept, and nothing else goes");
    assert.equal(cache.bytes, 8);
    cache.set("a", body(2));
    assert.equal(cache.bytes, 6);
  });

  test("serves a post's width variants and hero crops like its other images", async () => {
    // The hero's three width variants and three crops, and the body image's two width variants.
    const files = [...assets.values()].filter((asset) => asset.variantOf !== undefined);
    assert.equal(files.length, 8);
    assert.equal(files.filter((asset) => asset.crop !== undefined).length, 3);
    for (const asset of files) {
      const response = await serveMedia(get(asset.path, { acceptEncoding: "gzip" }), deps().deps);
      assert.equal(response.status, 200, asset.path);
      assert.equal(response.headers.get("content-type"), "image/webp");
      assert.equal(response.headers.get("content-encoding"), null);
      assert.equal(sha256(new Uint8Array(await response.arrayBuffer())), asset.sha256);
    }
  });

  test("streams a PNG and checks its hash", async () => {
    const response = await serveMedia(get(pngPath), deps().deps);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/png");
    const body = new Uint8Array(await response.arrayBuffer());
    assert.equal(response.headers.get("content-length"), String(body.length));
    assert.equal(sha256(body), assets.get(pngPath)?.sha256);
  });

  test("anything not listed in a rendered post's assets is a 404, never a blob lookup", async () => {
    const { deps: d } = deps({ reader: () => assert.fail("no blob may be read") as never });
    for (const request of [
      get(`/blog-media/${SLUG}/unknown.png`),
      get("/blog-media/withdrawn-post/og.png"),
      { method: "GET" as const, segments: [SLUG], ifNoneMatch: null },
      { method: "GET" as const, segments: [SLUG, "..", "og.png"], ifNoneMatch: null },
      { method: "GET" as const, segments: [`${SLUG}/hero.svg`], ifNoneMatch: null },
      { method: "GET" as const, segments: [SLUG, "notes.html"], ifNoneMatch: null },
      { method: "GET" as const, segments: undefined, ifNoneMatch: null },
    ]) {
      const response = await serveMedia(request, d);
      assert.equal(response.status, 404, JSON.stringify(request.segments));
      assert.equal(response.headers.get("cache-control"), "no-store");
      assertSecurityHeaders(response);
    }
    assert.equal(mediaSitePath(["a", "b.png"]), "/blog-media/a/b.png");
    assert.equal(mediaSitePath(["a/b", "c.png"]), null);
  });

  test("HEAD answers with the size and no body; a matching If-None-Match gets 304", async () => {
    const head = await serveMedia(get(pngPath, { method: "HEAD" }), deps().deps);
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-length"), String(fs.statSync(path.join(blobsDir, assets.get(pngPath)?.blob as string)).size));
    assert.equal(head.body, null);
    const etag = head.headers.get("etag");
    const notModified = await serveMedia(get(pngPath, { ifNoneMatch: etag }), deps().deps);
    assert.equal(notModified.status, 304);
    assertSecurityHeaders(notModified);
  });

  test("a PNG whose bytes do not match the document is cut short", async () => {
    const tampered = new Map(assets);
    tampered.set(pngPath, { ...(assets.get(pngPath) as AssetRef), sha256: "0".repeat(64) });
    const { deps: d, logged } = deps({}, tampered);
    const response = await serveMedia(get(pngPath), d);
    assert.equal(response.status, 200); // headers are sent before the last byte is checked
    await assert.rejects(response.arrayBuffer());
    assert.ok(logged.some((line) => line.includes("cut short")));
  });

  test("an SVG with a hash mismatch or active content is not served", async () => {
    const tampered = new Map(assets);
    tampered.set(svgPath, { ...(assets.get(svgPath) as AssetRef), sha256: "0".repeat(64) });
    const mismatch = await serveMedia(get(svgPath), deps({}, tampered).deps);
    assert.equal(mismatch.status, 502);
    assertSecurityHeaders(mismatch);

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-media-"));
    try {
      const evil = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
      fs.mkdirSync(path.join(dir, SLUG));
      fs.writeFileSync(path.join(dir, SLUG, "evil.svg"), evil);
      const evilPath = `/blog-media/${SLUG}/evil.svg`;
      const lookup = new Map([[evilPath, { slug: SLUG, path: evilPath, blob: `${SLUG}/evil.svg`, sha256: sha256(evil), isOgImage: false }]]);
      const { deps: d, logged } = deps({ reader: () => directoryBlobReader(dir) }, lookup);
      const response = await serveMedia(get(evilPath), d);
      assert.equal(response.status, 502);
      assert.ok(logged.some((line) => line.includes("<script>")));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("a listed asset missing from storage is a 404; a blog outage is a 503", async () => {
    const lookup = new Map([[`/blog-media/${SLUG}/gone.png`, { slug: SLUG, path: `/blog-media/${SLUG}/gone.png`, blob: `${SLUG}/gone.png`, sha256: "0".repeat(64), isOgImage: false }]]);
    const missing = await serveMedia(get(`/blog-media/${SLUG}/gone.png`), deps({}, lookup).deps);
    assert.equal(missing.status, 404);
    const failing: BlobReader = {
      description: "failing",
      open: async () => {
        throw new Error("storage refused the identity (HTTP 403)");
      },
      size: async () => 0,
    };
    const refused = await serveMedia(get(pngPath), deps({ reader: () => failing }).deps);
    assert.equal(refused.status, 502);
    const outage = await serveMedia(get(pngPath), deps({ findAsset: async () => Promise.reject(new Error("Cosmos DB is down")) }).deps);
    assert.equal(outage.status, 503);
    assertSecurityHeaders(outage);
  });

  test("verifyingStream holds the last chunk back until the hash matches", async () => {
    const bytes = new TextEncoder().encode("hello, world");
    const run = async (expected: string) => {
      const source = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes.slice(0, 5));
          controller.enqueue(bytes.slice(5));
          controller.close();
        },
      });
      const received: Uint8Array[] = [];
      const reader = source.pipeThrough(verifyingStream(expected, () => {})).getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return Buffer.concat(received).toString();
        received.push(value);
      }
    };
    assert.equal(await run(sha256(bytes)), "hello, world");
    await assert.rejects(run("0".repeat(64)));
  });
});
