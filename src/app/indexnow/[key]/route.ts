import { indexNowKeyFile } from "@/lib/indexnow";

/**
 * GET /<key>.txt (rewritten here by next.config.ts): the IndexNow key as text when INDEXNOW_KEY is
 * set and the name is exactly the key; a 404 for any other name, and for every name when it is
 * not set. Read on each request, so the key is the container's, not the build's.
 */
export const dynamic = "force-dynamic";

// The key file is for search engines to fetch, not to list: noindex on every answer.
const NOT_FOUND_HEADERS = { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" };

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const body = indexNowKeyFile(key);
  if (body === undefined) return new Response("Not found\n", { status: 404, headers: NOT_FOUND_HEADERS });
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}
