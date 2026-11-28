#!/usr/bin/env node
/**
 * Converts the work screenshots (1440x900 PNG) into the responsive WebP files the work showcase
 * serves from public/work/: <id>-640.webp, <id>-960.webp and <id>-1440.webp. Run it when a
 * screenshot changes and commit the output; the build does not run it (the PNGs are not in the
 * repository).
 *
 *   node scripts/build-work-images.mjs <folder with the PNG screenshots>
 *
 * The widths and ids are the ones src/lib/work.ts lists.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "work");

/** Screenshot file -> work id. */
const SOURCES = {
  "roadtrip-copilot.png": "roadtrip-copilot",
  "entra-permissions-analyzer.png": "entra-permissions-analyzer",
  "external-id-demo.png": "external-id-lab",
};
const WIDTHS = [640, 960, 1440];

const [sourceDir] = process.argv.slice(2);
if (!sourceDir) {
  console.error("usage: node scripts/build-work-images.mjs <folder with the PNG screenshots>");
  process.exit(1);
}

fs.mkdirSync(out, { recursive: true });
for (const [file, id] of Object.entries(SOURCES)) {
  const input = path.join(sourceDir, file);
  const { width, height } = await sharp(input).metadata();
  if (width !== 1440 || height !== 900) throw new Error(`${file} is ${width}x${height}, expected 1440x900`);
  for (const w of WIDTHS) {
    const target = path.join(out, `${id}-${w}.webp`);
    await sharp(input)
      .resize({ width: w })
      .webp({ quality: w >= 1440 ? 78 : 80, effort: 6, smartSubsample: true })
      .toFile(target);
    console.log(`${path.relative(root, target)}  ${(fs.statSync(target).size / 1024).toFixed(1)} KB`);
  }
}
