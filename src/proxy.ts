import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isUnpublished } from "@/lib/blog";
import { retiredPost } from "@/lib/gone";
import { isContractSlug } from "@/lib/revalidate";

/**
 * A post taken down in Blog Writer answers 410 Gone at /blog/<slug>: its document stays behind as a
 * tombstone (status unpublished), so the address is known to be gone, not mistyped. A page can only
 * answer 404 (notFound), so the check runs here, before the router reaches the page, against the
 * same blog cache the pages read (src/lib/blog.ts: one per process, shared through
 * processSingleton, which is how pages, route handlers and this proxy, each bundled with its own
 * copy of the loader, see one cache).
 *
 * Everything else goes on to the page as before: posts render, a renamed slug's stub is a 308, and
 * future posts and slugs that never existed are 404s. If the blog cannot be read, the page reports it
 * (HTTP 500), as it always has.
 */
export async function proxy(request: NextRequest): Promise<Response> {
  const slug = request.nextUrl.pathname.slice("/blog/".length);
  if (isContractSlug(slug)) {
    try {
      if (await isUnpublished(slug)) return retiredPost(request);
    } catch {
      // The page asks for the blog too, and reports the error (HTTP 500).
    }
  }
  return NextResponse.next();
}

export const config = { matcher: "/blog/:slug" };
