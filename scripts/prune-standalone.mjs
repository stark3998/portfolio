#!/usr/bin/env node
/**
 * Runs after `next build` (postbuild): takes the sources and test fixtures back out of
 * .next/standalone. The file tracer picks them up from the blog loader's fs and path calls (the
 * server code itself is bundled, so nothing reads them). next.config.ts's outputFileTracingExcludes
 * drops them from the traces of pages and route handlers, but Turbopack does not apply it to the
 * proxy (src/proxy.ts), which bundles the loader too, so they would reach the image.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const standalone = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".next", "standalone");

for (const dir of ["src", "test"]) {
  const target = path.join(standalone, dir);
  if (!fs.existsSync(target)) continue;
  fs.rmSync(target, { recursive: true, force: true });
  console.log(`[prune-standalone] removed .next/standalone/${dir}/`);
}
