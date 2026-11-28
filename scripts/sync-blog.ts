#!/usr/bin/env node
/**
 * Blog build step, run by `npm run blog:sync` and by `prebuild` before `next build`.
 * See src/lib/blog-sync.ts. Exits non-zero, with the reason, on any problem.
 *
 *   BLOG_SOURCE=fixtures npm run blog:sync   # offline, from test/fixtures/blog
 *   ALLOW_POST_DROP=1 npm run blog:sync      # accept a sharp drop in the post count
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { syncBlog } from "../src/lib/blog-sync.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const inActions = process.env.GITHUB_ACTIONS === "true";

/** GitHub Actions workflow-command escaping. */
function escapeCommand(value: string): string {
  return value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
}

function appendSummary(markdown: string): void {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) fs.appendFileSync(file, `${markdown}\n`);
}

const log = {
  info: (message: string) => console.log(`[blog] ${message}`),
  warn: (message: string) => {
    console.warn(`[blog] WARNING: ${message}`);
    if (inActions) console.log(`::warning title=Blog build::${escapeCommand(message)}`);
  },
};

try {
  const result = await syncBlog({ root, env: process.env, log });
  const { counts, assets, manifest, snapshot } = result;
  const summary =
    `${snapshot.posts.length} post(s) (${counts.v2} v2, ${counts.legacy} legacy), ${counts.redirects} redirect(s), ` +
    `${counts.skipped} skipped; media: ${assets.downloaded} downloaded, ${assets.reused} unchanged, ` +
    `${assets.removed} removed; manifest ${manifest.state}`;
  log.info(`snapshot written for ${snapshot.source}/${snapshot.container}: ${summary}`);
  appendSummary(`### Blog build\n\n${summary}.`);
  if (inActions && manifest.state === "updated" && manifest.text) {
    console.log(
      "::notice title=Blog manifest::content/blog-manifest.json changed in this build (CI does not commit it). " +
        "Copy it from the job summary and commit it to move the post-count floor."
    );
    appendSummary(`\nUpdated \`content/blog-manifest.json\` (commit it to move the post-count floor):\n\n\`\`\`json\n${manifest.text}\`\`\``);
  }
  process.exit(0);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[blog] ERROR: ${message}`);
  if (error instanceof Error && error.cause) console.error("[blog] cause:", error.cause);
  if (inActions) console.log(`::error title=Blog build failed::${escapeCommand(message)}`);
  appendSummary(`### Blog build failed\n\n\`\`\`\n${message}\n\`\`\``);
  process.exit(1);
}
