/**
 * GET /_bw/health: "ok" while the server process answers. Never touches Cosmos DB or Blob storage.
 *
 * Internal (the folder is %5Fbw because Next.js treats folders that start with "_" as private): the
 * server listens on 127.0.0.1 only, and Blog Writer's gateway never forwards /_bw/* from the public
 * site hosts.
 */
export const dynamic = "force-dynamic";

export function GET(): Response {
  return new Response("ok", {
    headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}
