/**
 * GET/HEAD /blog-media/<slug>/<file>: post media streamed from the private Blob container.
 *
 * A request path is only ever looked up in the assets[] of the rendered posts (exact site path ->
 * the blob the document names); URL segments are never turned into blob names, so nothing outside
 * those lists can be read. Unknown paths are 404.
 *
 * Every response carries nosniff and a sandboxing CSP: an SVG opened directly (a diagram's "View
 * full size") runs no script and loads nothing but the fonts embedded in it as data: URLs. The bytes
 * must hash to the document's SHA-256: an SVG is read whole and checked before it is sent
 * (blog-assets.ts, checkAssetContent); a raster image is streamed and its last chunk is held back
 * until the hash matches, so a mismatch ends the response incomplete and no cache keeps it. Names
 * are content-hashed, so successful responses are immutable, and the gzipped SVGs are kept in
 * memory by hash (GzipCache) instead of being read and compressed again for every request.
 *
 * Runs in Node directly (node:test) as well as in Next.js, so imports carry explicit extensions.
 */
import { createHash } from "node:crypto";
import { acceptsGzip, gzip, matchesEtag } from "./http-cache.ts";
import { AssetIntegrityError, BlobNotFoundError, checkAssetContent, sha256Hex } from "./blog-assets.ts";
import type { BlobBody, BlobReader } from "./blog-assets.ts";
import type { AssetRef } from "./blog-normalize.ts";
import { processSingleton } from "./process-singleton.ts";

export const MEDIA_PREFIX = "/blog-media/";

/** Content types by extension: the only files this route serves (the contract's assetPath list). */
export const MEDIA_CONTENT_TYPES: Readonly<Record<string, string>> = {
  avif: "image/avif",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
};

/**
 * On every media response, errors included. Blog Writer's diagrams embed their fonts in a <style>
 * as data: URLs (the only url() an SVG may hold besides #fragments, checkAssetContent).
 */
export const MEDIA_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox",
  "X-Content-Type-Options": "nosniff",
};

export const MEDIA_CACHE_CONTROL = "public, max-age=31536000, immutable";

/** SVGs are checked whole before they are sent; anything larger is refused. */
const MAX_SVG_BYTES = 5 * 1024 * 1024;

/** Memory for gzipped SVGs (the container has 0.5 GiB): a diagram with its fonts gzips to a few hundred KB. */
export const GZIP_CACHE_BYTES = 16 * 1024 * 1024;

/**
 * Gzipped SVGs by the SHA-256 of their plain bytes, least recently used first, within a byte
 * budget. A hit needs no Blob read: the bytes behind it hashed to that digest and passed the content
 * checks, which for an SVG depend on the bytes alone (only an ogImage, a PNG, is checked for more).
 */
export class GzipCache {
  readonly budget: number;
  private readonly entries = new Map<string, Uint8Array<ArrayBuffer>>();
  private held = 0;

  constructor(budget: number) {
    this.budget = budget;
  }

  /** The bytes held. */
  get bytes(): number {
    return this.held;
  }

  get(sha256: string): Uint8Array<ArrayBuffer> | undefined {
    const body = this.entries.get(sha256);
    if (body) {
      // Now the most recently used.
      this.entries.delete(sha256);
      this.entries.set(sha256, body);
    }
    return body;
  }

  /** Keeps `body`, dropping the least recently used entries beyond the budget (a body larger than the budget is not kept). */
  set(sha256: string, body: Uint8Array<ArrayBuffer>): void {
    const previous = this.entries.get(sha256);
    if (previous) {
      this.entries.delete(sha256);
      this.held -= previous.byteLength;
    }
    if (body.byteLength > this.budget) return;
    this.entries.set(sha256, body);
    this.held += body.byteLength;
    for (const [key, value] of this.entries) {
      if (this.held <= this.budget) break;
      this.entries.delete(key);
      this.held -= value.byteLength;
    }
  }
}

/** The process's cache (Next.js may bundle this module more than once). */
function sharedGzipCache(): GzipCache {
  return processSingleton("blog-media-gzip", () => new GzipCache(GZIP_CACHE_BYTES));
}

/** The site path for the route's [...path] segments: /blog-media/<slug>/<file>, or null. */
export function mediaSitePath(segments: readonly string[] | undefined): string | null {
  if (!segments || segments.length !== 2) return null;
  if (segments.some((segment) => segment === "" || segment.includes("/") || segment.includes("\\"))) return null;
  return `${MEDIA_PREFIX}${segments[0]}/${segments[1]}`;
}

export function mediaContentType(sitePath: string): string | null {
  const match = /\.([a-z0-9]+)$/u.exec(sitePath);
  return (match && MEDIA_CONTENT_TYPES[match[1]]) || null;
}

function errorResponse(status: number, method: string): Response {
  const text = status === 404 ? "Not found\n" : "Media unavailable\n";
  return new Response(method === "HEAD" ? null : text, {
    status,
    headers: { ...MEDIA_SECURITY_HEADERS, "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}

/** A strong validator: the content hash the document lists (and -gz for the gzipped SVG, another set of bytes). */
function etagOf(asset: AssetRef, gzipped = false): string {
  return gzipped ? `"${asset.sha256}-gz"` : `"${asset.sha256}"`;
}

/**
 * Passes the bytes through, holding back the last chunk until the whole stream hashes to
 * `expected`. A mismatch errors the stream before its end.
 */
export function verifyingStream(expected: string, onMismatch: (actual: string) => void): TransformStream<Uint8Array, Uint8Array> {
  const hash = createHash("sha256");
  let held: Uint8Array | undefined;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      hash.update(chunk);
      if (held) controller.enqueue(held);
      held = chunk;
    },
    flush(controller) {
      const actual = hash.digest("hex");
      if (actual !== expected) {
        onMismatch(actual);
        controller.error(new AssetIntegrityError(`sha256 mismatch: expected ${expected}, got ${actual}`));
        return;
      }
      if (held) controller.enqueue(held);
    },
  });
}

/** The whole body, or null (and the stream cancelled) once it exceeds `limit` bytes. */
async function readAtMost(body: BlobBody, limit: number): Promise<Buffer | null> {
  if (body.contentLength !== undefined && body.contentLength > limit) {
    await body.stream.cancel();
    return null;
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = body.stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks, total);
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

export interface MediaRequest {
  method: "GET" | "HEAD";
  /** The route's [...path] segments. */
  segments: readonly string[] | undefined;
  ifNoneMatch: string | null;
  /** Accept-Encoding: an SVG (text, often hundreds of KB) is gzipped when the client takes it. */
  acceptEncoding?: string | null;
  signal?: AbortSignal;
}

export interface MediaDependencies {
  /** The rendered posts' asset for a site path, or null. */
  findAsset(sitePath: string): Promise<AssetRef | null>;
  reader(): BlobReader;
  log: { warn(message: string): void; error(message: string): void };
  /** Where gzipped SVGs are kept: the process's cache (GZIP_CACHE_BYTES) unless given. */
  gzipCache?: GzipCache;
}

export async function serveMedia(request: MediaRequest, deps: MediaDependencies): Promise<Response> {
  const { method } = request;
  const sitePath = mediaSitePath(request.segments);
  const contentType = sitePath ? mediaContentType(sitePath) : null;
  if (!sitePath || !contentType) return errorResponse(404, method);

  let asset: AssetRef | null;
  try {
    asset = await deps.findAsset(sitePath);
  } catch (error) {
    deps.log.error(`media ${sitePath}: the blog is unavailable (${error instanceof Error ? error.message : String(error)})`);
    return errorResponse(503, method);
  }
  if (!asset || mediaContentType(asset.path) !== contentType) return errorResponse(404, method);

  const svg = contentType === "image/svg+xml";
  // Raster images are compressed already; an SVG is text. HEAD answers for the plain bytes.
  const gzipped = svg && method === "GET" && acceptsGzip(request.acceptEncoding);
  const etag = etagOf(asset, gzipped);
  const headers: Record<string, string> = {
    ...MEDIA_SECURITY_HEADERS,
    "Cache-Control": MEDIA_CACHE_CONTROL,
    "Content-Type": contentType,
    ETag: etag,
    ...(svg ? { Vary: "Accept-Encoding" } : {}),
  };
  if (matchesEtag(request.ifNoneMatch, etag)) return new Response(null, { status: 304, headers });

  // A Response copies its body, so one cached buffer serves every request.
  const svgResponse = (body: Uint8Array<ArrayBuffer>) =>
    new Response(body, {
      status: 200,
      headers: { ...headers, ...(gzipped ? { "Content-Encoding": "gzip" } : {}), "Content-Length": String(body.byteLength) },
    });
  const gzipCache = deps.gzipCache ?? sharedGzipCache();
  const cached = gzipped ? gzipCache.get(asset.sha256) : undefined;
  if (cached) return svgResponse(cached);

  const where = `media ${asset.path} (blob ${asset.blob}, post ${asset.slug})`;
  try {
    const reader = deps.reader();
    if (method === "HEAD") {
      const size = await reader.size(asset.blob, request.signal);
      return new Response(null, { status: 200, headers: { ...headers, "Content-Length": String(size) } });
    }

    if (svg) {
      const bytes = await readAtMost(await reader.open(asset.blob, request.signal), MAX_SVG_BYTES);
      if (!bytes) {
        deps.log.error(`${where} is larger than ${MAX_SVG_BYTES} bytes; SVGs that large are not served`);
        return errorResponse(502, method);
      }
      const actual = sha256Hex(bytes);
      const problems = actual === asset.sha256 ? checkAssetContent(asset, bytes) : [`hashes to ${actual}, the document lists ${asset.sha256}`];
      if (problems.length > 0) {
        deps.log.error(`${where} is not served: ${problems.join("; ")}`);
        return errorResponse(502, method);
      }
      if (!gzipped) return svgResponse(new Uint8Array(bytes));
      const body = gzip(bytes);
      gzipCache.set(asset.sha256, body);
      return svgResponse(body);
    }

    const body = await reader.open(asset.blob, request.signal);
    const stream = body.stream.pipeThrough(
      verifyingStream(asset.sha256, (actual) =>
        deps.log.error(`${where} hashes to ${actual}, the document lists ${asset.sha256}; the response was cut short`)
      )
    );
    if (body.contentLength !== undefined) headers["Content-Length"] = String(body.contentLength);
    return new Response(stream, { status: 200, headers });
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      deps.log.error(`${where}: ${error.message}`);
      return errorResponse(404, method);
    }
    if (request.signal?.aborted) return errorResponse(499, method);
    deps.log.error(`${where}: ${error instanceof Error ? error.message : String(error)}`);
    return errorResponse(502, method);
  }
}
