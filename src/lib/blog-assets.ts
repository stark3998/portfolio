/**
 * Post media in the private Blob container (Entra ID, no public access), served by this site under
 * /blog-media/<slug>/<file> (src/lib/blog-media.ts). Pages reference media on the site's own origin.
 *
 * Only paths listed in a rendered post's assets[] are served, each from the blob the document names
 * for it. Each file must match the SHA-256 in its document. Files are also checked for what they
 * claim to be (image signatures, a 1200x630 PNG for ogImage), and SVGs, which a browser executes
 * when opened directly, must carry nothing active (scripts, event handlers, foreignObject,
 * animation, external references).
 *
 * Runs in Node directly (node:test) as well as in Next.js, so imports carry explicit extensions.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { BlobServiceClient } from "@azure/storage-blob";
import type { ContainerClient } from "@azure/storage-blob";
import type { TokenCredential } from "@azure/identity";
import type { AssetRef } from "./blog-normalize.ts";
import { DEFAULT_BLOB_CONTAINER } from "./blog-types.ts";
import type { Environment } from "./cosmos.ts";
import { processSingleton } from "./process-singleton.ts";

export interface BlobSettings {
  endpoint: string;
  container: string;
}

const HTTPS_ENDPOINT = /^https:\/\/[^\s/?#]+\/?$/u;
const BLOB_CONTAINER_NAME = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){2,62}$/u;

/** Reads BLOB_ENDPOINT and BLOB_CONTAINER. */
export function readBlobSettings(env: Environment): { settings?: BlobSettings; problems: string[] } {
  const endpoint = env.BLOB_ENDPOINT?.trim() ?? "";
  const container = env.BLOB_CONTAINER?.trim() || DEFAULT_BLOB_CONTAINER;
  const problems: string[] = [];
  if (!endpoint) problems.push("BLOB_ENDPOINT is not set (https://<account>.blob.core.windows.net/)");
  else if (!HTTPS_ENDPOINT.test(endpoint)) problems.push("BLOB_ENDPOINT must be an https:// account endpoint");
  if (!BLOB_CONTAINER_NAME.test(container)) problems.push("BLOB_CONTAINER is not a valid container name");
  return problems.length > 0 ? { problems } : { settings: { endpoint, container }, problems };
}

export interface BlobBody {
  stream: ReadableStream<Uint8Array>;
  /** Bytes, when the store reports it. */
  contentLength?: number;
}

export interface BlobReader {
  description: string;
  /** The blob as a stream (the caller must consume or cancel it). */
  open(blobName: string, signal?: AbortSignal): Promise<BlobBody>;
  /** The blob's size in bytes. */
  size(blobName: string, signal?: AbortSignal): Promise<number>;
}

/** The blob does not exist (HTTP 404 from storage, or no such fixture file). */
export class BlobNotFoundError extends Error {
  name = "BlobNotFoundError";
}

function statusOf(error: unknown): unknown {
  return typeof error === "object" && error !== null ? (error as { statusCode?: unknown }).statusCode : undefined;
}

function describeBlobError(error: unknown, blobName: string, settings: BlobSettings): string {
  const status = statusOf(error);
  const message = error instanceof Error ? error.message.split("\n")[0] : String(error);
  const where = `blob ${blobName} in ${settings.endpoint} container ${settings.container}`;
  if (status === 404) return `Asset ${where} does not exist (HTTP 404).`;
  if (status === 401 || status === 403) {
    return `Blob storage refused the site identity (HTTP ${status}) for ${where}. It needs Storage Blob Data Reader on that container.`;
  }
  return `Could not read ${where}: ${message}`;
}

function blobContainer(settings: BlobSettings, credential: TokenCredential): ContainerClient {
  const service = processSingleton(
    `blob-service:${settings.endpoint}`,
    () => new BlobServiceClient(settings.endpoint, credential)
  );
  return service.getContainerClient(settings.container);
}

/** Reads blobs from the private container with the site's Entra ID credential. */
export function azureBlobReader(settings: BlobSettings, credential: TokenCredential): BlobReader {
  const container = blobContainer(settings, credential);
  const failed = (error: unknown, blobName: string): Error => {
    const message = describeBlobError(error, blobName, settings);
    return statusOf(error) === 404 ? new BlobNotFoundError(message, { cause: error }) : new Error(message, { cause: error });
  };
  return {
    description: `${settings.endpoint} container ${settings.container}`,
    async open(blobName, signal) {
      try {
        const response = await container.getBlobClient(blobName).download(0, undefined, { abortSignal: signal });
        const body = response.readableStreamBody;
        if (!body) throw new Error("the download returned no body");
        return {
          stream: Readable.toWeb(body as Readable) as unknown as ReadableStream<Uint8Array>,
          contentLength: response.contentLength,
        };
      } catch (error) {
        throw failed(error, blobName);
      }
    },
    async size(blobName, signal) {
      try {
        const properties = await container.getBlobClient(blobName).getProperties({ abortSignal: signal });
        return properties.contentLength ?? 0;
      } catch (error) {
        throw failed(error, blobName);
      }
    },
  };
}

/** Reads blobs from a local directory laid out like the container (BLOG_SOURCE=fixtures). */
export function directoryBlobReader(root: string): BlobReader {
  const base = path.resolve(root);
  const locate = (blobName: string): string => {
    const file = path.resolve(base, ...blobName.split("/"));
    if (!file.startsWith(base + path.sep)) {
      throw new Error(`blob name ${JSON.stringify(blobName)} escapes ${base}`);
    }
    return file;
  };
  const missing = (error: unknown, blobName: string): Error =>
    (error as { code?: unknown }).code === "ENOENT"
      ? new BlobNotFoundError(`fixture blob ${blobName} does not exist`, { cause: error })
      : (error as Error);
  return {
    description: base,
    async open(blobName) {
      const file = locate(blobName);
      try {
        const { size } = await fs.stat(file);
        return {
          stream: Readable.toWeb(createReadStream(file)) as unknown as ReadableStream<Uint8Array>,
          contentLength: size,
        };
      } catch (error) {
        throw missing(error, blobName);
      }
    },
    async size(blobName) {
      try {
        return (await fs.stat(locate(blobName))).size;
      } catch (error) {
        throw missing(error, blobName);
      }
    },
  };
}

export class AssetIntegrityError extends Error {
  name = "AssetIntegrityError";
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function startsWith(bytes: Buffer, ascii: string, offset = 0): boolean {
  return bytes.subarray(offset, offset + ascii.length).toString("latin1") === ascii;
}

/** Elements and attributes that make an SVG active or make it load something from elsewhere. */
const SVG_FORBIDDEN: Array<[RegExp, string]> = [
  [/<script[\s/>]/iu, "a <script> element"],
  [/<foreignObject[\s/>]/iu, "a <foreignObject> element"],
  [/<(?:animate|animateMotion|animateTransform|set|iframe|embed|object)[\s/>]/iu, "an animation or embedding element"],
  [/<[^>]*\son[a-z]+\s*=/iu, "an event handler attribute"],
  [/<[^>]*(?:href|src)\s*=\s*["']?\s*(?!#|data:image\/(?:png|jpeg|gif|webp|avif)[;,])/iu, "a reference that is not a #fragment"],
  [/url\(\s*["']?\s*(?!#|data:)/iu, "a url() that is not a #fragment or data: URL"],
  [/@import/iu, "a CSS @import"],
  [/<!ENTITY/iu, "an XML entity declaration"],
  [/<\?xml-stylesheet/iu, "an xml-stylesheet instruction"],
];

/** Returns why `bytes` is not acceptable for `asset` (empty when it is). */
export function checkAssetContent(asset: AssetRef, bytes: Buffer): string[] {
  const extension = path.extname(asset.path).slice(1).toLowerCase();
  const problems: string[] = [];
  switch (extension) {
    case "png":
      if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) problems.push("is not a PNG file");
      break;
    case "jpg":
    case "jpeg":
      if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) problems.push("is not a JPEG file");
      break;
    case "gif":
      if (!startsWith(bytes, "GIF87a") && !startsWith(bytes, "GIF89a")) problems.push("is not a GIF file");
      break;
    case "webp":
      if (!startsWith(bytes, "RIFF") || !startsWith(bytes, "WEBP", 8)) problems.push("is not a WebP file");
      break;
    case "avif":
      if (!startsWith(bytes, "ftyp", 4) || !bytes.subarray(8, 32).toString("latin1").match(/avi[fs]/u)) {
        problems.push("is not an AVIF file");
      }
      break;
    case "svg": {
      const text = bytes.toString("utf8");
      if (!/<svg[\s>]/iu.test(text)) problems.push("is not an SVG document");
      for (const [pattern, what] of SVG_FORBIDDEN) {
        if (pattern.test(text)) problems.push(`contains ${what}`);
      }
      break;
    }
    default:
      problems.push(`has an unsupported extension .${extension}`);
  }
  if (asset.isOgImage) {
    const isPng = bytes.subarray(0, 8).equals(PNG_SIGNATURE) && startsWith(bytes, "IHDR", 12);
    const width = isPng ? bytes.readUInt32BE(16) : 0;
    const height = isPng ? bytes.readUInt32BE(20) : 0;
    if (width !== 1200 || height !== 630) {
      problems.push(`is the ogImage but not a 1200x630 PNG (${isPng ? `${width}x${height}` : "not a PNG"})`);
    }
  }
  return problems;
}
