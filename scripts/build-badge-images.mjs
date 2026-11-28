#!/usr/bin/env node
/**
 * Downloads the certification badges from Credly and writes the small WebP copies the site serves
 * from public/badges/ (128 px: the badges show at 52 and 64 px, sharp on 2x screens). Run it when a
 * certification is added or its badge changes, and commit the output; the build does not run it.
 *
 *   node scripts/build-badge-images.mjs
 *
 * The file names are the `image` paths in CERTIFICATIONS (src/lib/profile.ts); SOURCES below maps
 * each one to the badge's original image on Credly.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CERTIFICATIONS } from "../src/lib/profile.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "badges");
const SIZE = 128;

/** public/badges/<file> -> the badge image on Credly. */
const SOURCES = {
  "azure-solutions-architect-expert.webp":
    "https://images.credly.com/images/987adb7e-49be-4e24-b67e-55986bd3fe66/azure-solutions-architect-expert-600x600.png",
  "devops-engineer-expert.webp":
    "https://images.credly.com/images/c3ab66f8-5d59-4afa-a6c2-0ba30a1989ca/CERT-Expert-DevOps-Engineer-600x600.png",
  "azure-security-engineer-associate.webp":
    "https://images.credly.com/images/1ad16b6f-2c71-4a2e-ae74-ec69c4766039/azure-security-engineer-associate600x600.png",
  "azure-developer-associate.webp":
    "https://images.credly.com/images/63316b60-f62d-4e51-aacc-c23cb850089c/azure-developer-associate-600x600.png",
  "azure-data-engineer-associate.webp":
    "https://images.credly.com/images/61542181-0e8d-496c-a17c-3d4bf590eda1/azure-data-engineer-associate-600x600.png",
  "azure-network-engineer-associate.webp":
    "https://images.credly.com/images/c3a2e51d-7984-48cc-a4cb-88d4e8487037/azure-network-engineer-associate-600x600.png",
  "azure-database-administrator-associate.webp":
    "https://images.credly.com/images/edc0b0d8-55ec-4dfe-9353-22c1bc4e07e8/azure-database-administrator-associate-600x600.png",
  "azure-iot-developer-specialty.webp":
    "https://images.credly.com/images/2711b780-c3f1-4678-a9ae-f6c49c379189/specialty-azure-iot-developer-600x600.png",
  "azure-ai-fundamentals.webp":
    "https://images.credly.com/images/4136ced8-75d5-4afb-8677-40b6236e2672/azure-ai-fundamentals-600x600.png",
  "azure-data-fundamentals.webp":
    "https://images.credly.com/images/70eb1e3f-d4de-4377-a062-b20fb29594ea/azure-data-fundamentals-600x600.png",
  "azure-fundamentals.webp": "https://images.credly.com/images/be8fcaeb-c769-4858-b567-ffaaa73ce8cf/image.png",
  "claude-certified-associate-foundations.webp":
    "https://images.credly.com/images/a6387cbd-5ac1-4894-833a-da2cbc28587e/blob",
  "claude-certified-architect-foundations.webp":
    "https://images.credly.com/images/f2040db3-3904-4240-8966-e87b1510bea0/blob",
};

fs.mkdirSync(out, { recursive: true });
let failed = false;
for (const cert of CERTIFICATIONS) {
  const file = path.basename(cert.image);
  const source = SOURCES[file];
  if (!cert.image.startsWith("/badges/") || !source) {
    console.error(`${cert.title}: no Credly source for ${cert.image}; add it to SOURCES`);
    failed = true;
    continue;
  }
  const response = await fetch(source, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    console.error(`${cert.title}: ${source} answered ${response.status}`);
    failed = true;
    continue;
  }
  const input = Buffer.from(await response.arrayBuffer());
  const target = path.join(out, file);
  await sharp(input)
    .resize(SIZE, SIZE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 100, effort: 6 })
    .toFile(target);
  console.log(`${file}: ${fs.statSync(target).size} bytes`);
}
process.exit(failed ? 1 : 0);
