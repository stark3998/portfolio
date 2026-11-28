/**
 * POST /_bw/revalidate with `x-bw-internal: 1` and `{ "slugs"?: string[] }`: Blog Writer calls it
 * after it upserts a published-blogs document. It drops the blog cache, revalidates the pages that
 * show posts and starts the reload, so the next GET /blog/<slug> renders the new version.
 *
 * Internal (the folder is %5Fbw because Next.js treats folders that start with "_" as private): the
 * server listens on 127.0.0.1 only, Blog Writer's gateway never forwards /_bw/* (nor anything but
 * GET and HEAD) and strips x-bw-* headers from public requests. Without the header: 404.
 */
import { revalidatePath } from "next/cache";
import { invalidateBlogData, refreshBlogData } from "@/lib/blog";
import { isInternalRequest, parseRevalidateBody, readBodyText, revalidationPaths } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

function json(body: unknown, status: number): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function notFound(): Response {
  return new Response("Not found\n", {
    status: 404,
    headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!isInternalRequest(request.headers)) return notFound();

  const text = await readBodyText(request);
  if (text === null) return json({ error: "the body is too large" }, 413);
  const parsed = parseRevalidateBody(text);
  if ("error" in parsed) return json({ error: parsed.error }, 400);

  invalidateBlogData();
  const paths = revalidationPaths(parsed.slugs);
  for (const path of paths) revalidatePath(path);
  refreshBlogData();
  console.log(`[blog] revalidated ${paths.join(" ")}`);
  return json({ revalidated: paths }, 200);
}

/** Every other method is a 404 too (Next.js would answer OPTIONS with 204 and the rest with 405). */
export const GET = notFound;
export const HEAD = notFound;
export const OPTIONS = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
