/**
 * Post-count floor for the blog build. content/blog-manifest.json (committed) records how many posts
 * each container returned in the last recorded build. A build that gets fewer than
 * max(1, 50% of that count) fails, so a wrong account, an empty container or a broken query can
 * never silently publish an empty or half-empty blog. ALLOW_POST_DROP=1 accepts the drop.
 *
 * Successful builds rewrite the file. CI never commits it: commit it after a local build (or
 * copy it from the CI job summary) to move the floor.
 *
 * Runs in Node directly (scripts/sync-blog.ts, node:test), so imports carry explicit extensions.
 */
import fs from "node:fs";

export interface ManifestEntry {
  count: number;
  slugs: string[];
}

export interface BlogManifest {
  $comment?: string;
  containers: Record<string, ManifestEntry>;
}

export const MANIFEST_RELATIVE_PATH = "content/blog-manifest.json";

export const MANIFEST_COMMENT =
  "Post-count floor for the blog build (scripts/sync-blog.ts): a build fails when a container returns " +
  "fewer than max(1, 50% of count) posts, unless ALLOW_POST_DROP=1. Builds rewrite this file; CI does " +
  "not commit it, so commit it after a local build or copy it from the CI job summary.";

function isEntry(value: unknown): value is ManifestEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    Number.isInteger(entry.count) &&
    (entry.count as number) >= 0 &&
    Array.isArray(entry.slugs) &&
    entry.slugs.every((slug) => typeof slug === "string")
  );
}

/** Reads the manifest; a missing file means no floor yet (every build still needs one post). */
export function readManifest(file: string): BlogManifest {
  if (!fs.existsSync(file)) return { $comment: MANIFEST_COMMENT, containers: {} };
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${(error as Error).message}`);
  }
  const containers = (parsed as { containers?: unknown } | null)?.containers;
  if (typeof containers !== "object" || containers === null || Array.isArray(containers)) {
    throw new Error(`${file} must hold {"containers": {"<container>": {"count": n, "slugs": [...]}}}`);
  }
  for (const [name, entry] of Object.entries(containers)) {
    if (!isEntry(entry)) throw new Error(`${file}: containers.${name} must be {"count": n, "slugs": [...]}`);
  }
  return { $comment: MANIFEST_COMMENT, containers: containers as Record<string, ManifestEntry> };
}

export interface PostCountCheck {
  ok: boolean;
  previous: number;
  current: number;
  /** Fewest posts that pass: max(1, 50% of previous), rounded up. */
  minimum: number;
  /** Slugs recorded last time that are missing now. */
  missing: string[];
}

export function checkPostCount(previous: ManifestEntry | undefined, currentSlugs: string[]): PostCountCheck {
  const previousCount = previous?.count ?? 0;
  const minimum = Math.ceil(Math.max(1, previousCount * 0.5));
  const current = new Set(currentSlugs);
  return {
    ok: current.size >= minimum,
    previous: previousCount,
    current: current.size,
    minimum,
    missing: (previous?.slugs ?? []).filter((slug) => !current.has(slug)),
  };
}

export function describePostCountFailure(container: string, check: PostCountCheck): string {
  const shown = check.missing.slice(0, 15).join(", ");
  const more = check.missing.length > 15 ? ` and ${check.missing.length - 15} more` : "";
  return [
    `Post count dropped sharply: ${container} returned ${check.current} post(s), but ${MANIFEST_RELATIVE_PATH} ` +
      `records ${check.previous}; a build needs at least ${check.minimum}.`,
    check.missing.length > 0 ? `Missing since the last recorded build: ${shown}${more}.` : "",
    "If the drop is intended (for example the first build against a new account that has not been " +
      "migrated yet), rerun with ALLOW_POST_DROP=1 (the deploy workflow's allow_post_drop input), then " +
      `commit the updated ${MANIFEST_RELATIVE_PATH}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** The manifest with `container` set to the posts of this build. */
export function withContainer(manifest: BlogManifest, container: string, slugs: string[]): BlogManifest {
  const containers: Record<string, ManifestEntry> = { ...manifest.containers };
  const sorted = [...new Set(slugs)].sort();
  containers[container] = { count: sorted.length, slugs: sorted };
  const ordered = Object.fromEntries(Object.entries(containers).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return { $comment: MANIFEST_COMMENT, containers: ordered };
}

export function serializeManifest(manifest: BlogManifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/** Writes the manifest when its content changed. Returns whether it wrote. */
export function writeManifestIfChanged(file: string, manifest: BlogManifest): boolean {
  const text = serializeManifest(manifest);
  if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === text) return false;
  fs.writeFileSync(file, text);
  return true;
}
