/**
 * Pages removed on purpose answer 410 Gone, not 404: search engines drop a 410 from their index
 * sooner. The Frontier Threat Defense pages and documents were taken down for good; each path
 * below has a route.ts that answers with `gone`.
 */
export const GONE_PATHS = [
  "/frontier-threat-defense",
  "/ai/frontier-threat-defense-kill-chain",
  "/ai/frontier-threat-defense-program-strategy",
  "/artifacts/frontier-threat-defense-kill-chain.html",
  "/artifacts/frontier-threat-defense-program-strategy.html",
] as const;

/** The response of a removed page: 410 Gone, for GET and HEAD. */
export function gone(request: Request): Response {
  return new Response(request.method === "HEAD" ? null : "Gone: this page was removed and will not come back.\n", {
    status: 410,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
      "x-robots-tag": "noindex",
    },
  });
}
