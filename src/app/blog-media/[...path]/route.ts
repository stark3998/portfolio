import { getMediaAsset, getMediaReader } from "@/lib/blog";
import { serveMedia } from "@/lib/blog-media";

/** Post media from the private Blob container: see src/lib/blog-media.ts. */
export const dynamic = "force-dynamic";

const log = {
  warn: (message: string) => console.warn(`[blog-media] WARNING: ${message}`),
  error: (message: string) => console.error(`[blog-media] ERROR: ${message}`),
};

const dependencies = { findAsset: getMediaAsset, reader: getMediaReader, log };

function handler(method: "GET" | "HEAD") {
  return async (request: Request, context: { params: Promise<{ path: string[] }> }): Promise<Response> => {
    const { path } = await context.params;
    return serveMedia(
      {
        method,
        segments: path,
        ifNoneMatch: request.headers.get("if-none-match"),
        acceptEncoding: request.headers.get("accept-encoding"),
        signal: request.signal,
      },
      dependencies
    );
  };
}

export const GET = handler("GET");
export const HEAD = handler("HEAD");
