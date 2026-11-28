/**
 * Conditional requests and compression for the responses the site builds itself (feeds, SVG
 * media). Next.js compresses its pages but not what route handlers return, and Blog Writer's gateway
 * passes bytes through as they are.
 *
 * Runs in Node directly (node:test) as well as in Next.js, so imports carry explicit extensions.
 */
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

/** Whether the client takes gzip (Accept-Encoding: gzip, not with q=0). */
export function acceptsGzip(acceptEncoding: string | null | undefined): boolean {
  if (!acceptEncoding) return false;
  return acceptEncoding.split(",").some((part) => {
    const [coding, ...params] = part.trim().toLowerCase().split(";");
    if (coding.trim() !== "gzip" && coding.trim() !== "*") return false;
    const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
    return !q || Number(q.slice(2)) > 0;
  });
}

/** Whether If-None-Match names this ETag (weak comparison: W/ prefixes are ignored), or is "*". */
export function matchesEtag(ifNoneMatch: string | null | undefined, etag: string): boolean {
  if (!ifNoneMatch) return false;
  const bare = (value: string) => value.trim().replace(/^W\//u, "");
  return ifNoneMatch.split(",").some((value) => value.trim() === "*" || bare(value) === bare(etag));
}

/** A weak ETag for a body: the same for every encoding of it. */
export function weakEtag(body: string | Uint8Array): string {
  return `W/"${createHash("sha1").update(body).digest("hex")}"`;
}

/** Whether If-Modified-Since is at or after lastModified (HTTP dates have whole seconds). */
export function notModifiedSince(ifModifiedSince: string | null | undefined, lastModified: Date | undefined): boolean {
  if (!ifModifiedSince || !lastModified) return false;
  const since = Date.parse(ifModifiedSince);
  return !Number.isNaN(since) && Math.floor(lastModified.getTime() / 1000) <= Math.floor(since / 1000);
}

export function gzip(body: string | Uint8Array): Uint8Array<ArrayBuffer> {
  return new Uint8Array(gzipSync(body));
}
