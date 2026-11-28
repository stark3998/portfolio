/**
 * Copies every asset of every rendered post from the private Blob container (Entra ID, no public
 * access) into public/blog-media/<slug>/..., so pages reference media on this site's own origin.
 *
 * Each file must match the SHA-256 in its document; a mismatch fails the build. Files are also
 * checked for what they claim to be (image signatures, a 1200x630 PNG for ogImage), and SVGs, which
 * a browser executes when opened directly from this origin, must carry nothing active (scripts,
 * event handlers, foreignObject, animation, external references).
 *
 * Runs in Node directly (scripts/sync-blog.ts, node:test), so imports carry explicit extensions.
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { BlobServiceClient } from "@azure/storage-blob";
import type { TokenCredential } from "@azure/identity";
import type { AssetRef } from "./blog-normalize.ts";
import { DEFAULT_BLOB_CONTAINER } from "./blog-types.ts";
import type { Environment } from "./cosmos.ts";

export interface BlobSettings {
  endpoint: string;
  container: string;
}

const HTTPS_ENDPOINT = /^https:\/\/[^\s/?#]+\/?$/u;
const BLOB_CONTAINER_NAME = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){2,62}$/u;
const MEDIA_PREFIX = "/blog-media/";
const CONCURRENCY = 6;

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

export interface BlobReader {
  description: string;
  read(blobName: string): Promise<Buffer>;
}

function describeBlobError(error: unknown, blobName: string, settings: BlobSettings): string {
  const status = typeof error === "object" && error !== null ? (error as { statusCode?: unknown }).statusCode : undefined;
  const message = error instanceof Error ? error.message.split("\n")[0] : String(error);
  const where = `blob ${blobName} in ${settings.endpoint} container ${settings.container}`;
  if (status === 404) return `Asset ${where} does not exist (HTTP 404).`;
  if (status === 401 || status === 403) {
    return `Blob storage refused the build identity (HTTP ${status}) for ${where}. It needs Storage Blob Data Reader on that container.`;
  }
  return `Could not download ${where}: ${message}`;
}

/** Reads blobs from the private container with the build's Entra ID credential. */
export function azureBlobReader(settings: BlobSettings, credential: TokenCredential): BlobReader {
  const container = new BlobServiceClient(settings.endpoint, credential).getContainerClient(settings.container);
  return {
    description: `${settings.endpoint} container ${settings.container}`,
    async read(blobName) {
      try {
        return await container.getBlobClient(blobName).downloadToBuffer();
      } catch (error) {
        throw new Error(describeBlobError(error, blobName, settings), { cause: error });
      }
    },
  };
}

/** Reads blobs from a local directory laid out like the container (fixture builds). */
export function directoryBlobReader(root: string): BlobReader {
  const base = path.resolve(root);
  return {
    description: base,
    async read(blobName) {
      const file = path.resolve(base, ...blobName.split("/"));
      if (!file.startsWith(base + path.sep)) {
        throw new Error(`blob name ${JSON.stringify(blobName)} escapes ${base}`);
      }
      return fs.readFile(file);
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

async function readIfExists(file: string): Promise<Buffer | undefined> {
  try {
    return await fs.readFile(file);
  } catch {
    return undefined;
  }
}

async function removeUnexpected(directory: string, expected: Set<string>): Promise<number> {
  let entries: Array<import("node:fs").Dirent>;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch {
    return 0;
  }
  let removed = 0;
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      removed += await removeUnexpected(full, expected);
      if ((await fs.readdir(full)).length === 0) await fs.rmdir(full);
    } else if (!expected.has(full)) {
      await fs.rm(full, { force: true });
      removed += 1;
    }
  }
  return removed;
}

export interface AssetSyncResult {
  downloaded: number;
  reused: number;
  removed: number;
}

/**
 * Makes public/blog-media hold exactly `assets`: verified downloads, unchanged files reused, files
 * of removed posts deleted. Throws AssetIntegrityError on a hash mismatch or a rejected file.
 */
export async function syncAssets(assets: AssetRef[], reader: BlobReader, publicDir: string): Promise<AssetSyncResult> {
  const mediaRoot = path.resolve(publicDir, "blog-media");
  const targets = new Map<string, AssetRef>();
  for (const asset of assets) {
    if (!asset.path.startsWith(MEDIA_PREFIX) || asset.path !== `${MEDIA_PREFIX}${asset.blob}`) {
      throw new AssetIntegrityError(`asset ${asset.path} of ${asset.slug} is not ${MEDIA_PREFIX}<blob>`);
    }
    const file = path.resolve(mediaRoot, ...asset.blob.split("/"));
    if (!file.startsWith(mediaRoot + path.sep)) {
      throw new AssetIntegrityError(`asset ${asset.path} of ${asset.slug} escapes ${mediaRoot}`);
    }
    targets.set(file, asset);
  }

  const result: AssetSyncResult = { downloaded: 0, reused: 0, removed: 0 };
  const queue = [...targets.entries()];
  const work = async (file: string, asset: AssetRef): Promise<void> => {
    const existing = await readIfExists(file);
    const reuse = existing !== undefined && sha256Hex(existing) === asset.sha256;
    const bytes = reuse ? existing : await reader.read(asset.blob);
    const actual = sha256Hex(bytes);
    if (actual !== asset.sha256) {
      throw new AssetIntegrityError(
        `sha256 mismatch for ${asset.path} (post ${asset.slug}): blob ${asset.blob} hashes to ${actual}, ` +
          `the document lists ${asset.sha256}`
      );
    }
    const problems = checkAssetContent(asset, bytes);
    if (problems.length > 0) {
      throw new AssetIntegrityError(`asset ${asset.path} (post ${asset.slug}) ${problems.join("; ")}`);
    }
    if (reuse) {
      result.reused += 1;
    } else {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, bytes);
      result.downloaded += 1;
    }
  };
  const worker = async (): Promise<void> => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        await work(...next);
      } catch (error) {
        queue.length = 0; // stop the other workers after their current file
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
  result.removed = await removeUnexpected(mediaRoot, new Set(targets.keys()));
  return result;
}
