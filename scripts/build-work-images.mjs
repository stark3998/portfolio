#!/usr/bin/env node
/**
 * Converts the work screenshots (PNG) into the responsive WebP files the work showcase serves
 * from public/work/: <id>-<width>.webp at the widths src/lib/work.ts lists for the shot's kind.
 * Run it when a screenshot changes and commit the output; the build does not run it (the PNGs are
 * not in the repository).
 *
 *   node scripts/build-work-images.mjs <folder with the PNG screenshots>
 *
 * It converts the screenshots it finds in the folder and leaves the others alone:
 *
 *   desktop  1440x900 PNG                    -> 640, 960 and 1440 wide
 *   phone    1170x2532 PNG (390x844 at 3x)   -> 390, 780 and 1170 wide
 *
 * The phone shots are the apps' public pages, signed out, captured in light mode with the
 * Playwright CLI (a Chromium phone profile gives the 3x pixel ratio):
 *
 *   npx -y playwright@latest screenshot --device="Galaxy S8" --viewport-size=390,844 \
 *     --color-scheme=light --wait-for-timeout=3000 https://trips.jatinmadan.com/login roadtrip-copilot.png
 *   npx -y playwright@latest screenshot --device="Galaxy S8" --viewport-size=390,844 \
 *     --color-scheme=light --wait-for-timeout=3000 https://access.jatinmadan.com entra-permissions-analyzer.png
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "work");

/** Keep in step with WORK_SHOTS in src/lib/work.ts. */
const KINDS = {
  desktop: { width: 1440, height: 900, widths: [640, 960, 1440] },
  phone: { width: 1170, height: 2532, widths: [390, 780, 1170] },
};

/** Screenshot file -> work id and the kind of shot. */
const SOURCES = {
  "roadtrip-copilot.png": { id: "roadtrip-copilot", kind: "phone" },
  "entra-permissions-analyzer.png": { id: "entra-permissions-analyzer", kind: "phone" },
  "external-id-demo.png": { id: "external-id-lab", kind: "desktop" },
};

const [sourceDir] = process.argv.slice(2);
if (!sourceDir) {
  console.error("usage: node scripts/build-work-images.mjs <folder with the PNG screenshots>");
  process.exit(1);
}

fs.mkdirSync(out, { recursive: true });
let converted = 0;
for (const [file, { id, kind }] of Object.entries(SOURCES)) {
  const input = path.join(sourceDir, file);
  if (!fs.existsSync(input)) {
    console.log(`${file}: not in ${sourceDir}, skipped`);
    continue;
  }
  const expected = KINDS[kind];
  const { width, height } = await sharp(input).metadata();
  if (width !== expected.width || height !== expected.height) {
    throw new Error(`${file} is ${width}x${height}, expected ${expected.width}x${expected.height} (${kind})`);
  }
  for (const w of expected.widths) {
    const target = path.join(out, `${id}-${w}.webp`);
    await sharp(input)
      .resize({ width: w })
      .webp({ quality: w === expected.width ? 78 : 80, effort: 6, smartSubsample: true })
      .toFile(target);
    console.log(`${path.relative(root, target)}  ${(fs.statSync(target).size / 1024).toFixed(1)} KB`);
  }
  converted += 1;
}
if (converted === 0) {
  console.error(`no screenshots found in ${sourceDir}`);
  process.exit(1);
}
