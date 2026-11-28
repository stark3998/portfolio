/**
 * POST /_bw/revalidate (src/app/%5Fbw/revalidate/route.ts), called by Blog Writer after it upserts
 * a published-blogs document: request checks and the pages to refresh.
 *
 * Runs in Node directly (node:test) as well as in Next.js, so imports carry explicit extensions.
 */
import schema from "./published-blogs.v2.schema.json" with { type: "json" };

/** The caller must send `x-bw-internal: 1`; anything else gets a 404, as if the route did not exist. */
export const INTERNAL_HEADER = "x-bw-internal";

export const MAX_BODY_BYTES = 16 * 1024;
export const MAX_SLUGS = 100;

const SLUG = new RegExp(schema.$defs.slug.pattern, "u");
const SLUG_MAX_LENGTH = schema.$defs.slug.maxLength;

export function isInternalRequest(headers: Headers): boolean {
  return headers.get(INTERNAL_HEADER)?.trim() === "1";
}

/** A slug as the published-blogs contract defines it (lowercase kebab-case, at most 80). */
export function isContractSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= SLUG_MAX_LENGTH && SLUG.test(value);
}

/** `{ "slugs"?: string[] }` (an empty body counts as `{}`); unknown fields are ignored. */
export function parseRevalidateBody(text: string): { slugs: string[] } | { error: string } {
  let body: unknown = {};
  if (text.trim() !== "") {
    try {
      body = JSON.parse(text);
    } catch {
      return { error: "the body must be JSON: {\"slugs\": [\"<slug>\", ...]}" };
    }
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { error: "the body must be a JSON object: {\"slugs\": [\"<slug>\", ...]}" };
  }
  const slugs = (body as { slugs?: unknown }).slugs;
  if (slugs === undefined) return { slugs: [] };
  if (!Array.isArray(slugs)) return { error: "slugs must be an array of strings" };
  if (slugs.length > MAX_SLUGS) return { error: `at most ${MAX_SLUGS} slugs per request` };
  const invalid = slugs.filter((slug) => !isContractSlug(slug));
  if (invalid.length > 0) {
    return { error: `not a published-blogs slug: ${invalid.slice(0, 5).map((slug) => JSON.stringify(slug)).join(", ")}` };
  }
  return { slugs: [...new Set(slugs as string[])] };
}

/** Every page that shows the posts, plus each named post. */
export function revalidationPaths(slugs: readonly string[]): string[] {
  return ["/", "/blog", "/ai", ...slugs.map((slug) => `/blog/${slug}`), "/sitemap.xml", "/blog/rss.xml"];
}

/** The request body as text, or null when it is larger than `limit` bytes. */
export async function readBodyText(request: Request, limit: number = MAX_BODY_BYTES): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > limit) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, total).toString("utf8");
}
