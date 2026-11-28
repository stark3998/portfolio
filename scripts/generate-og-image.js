#!/usr/bin/env node

/**
 * Generates social/branding raster images as real PNG files in public/:
 *   - og-image.png    (1200×630)  Open Graph / Twitter card
 *   - icon.png        (512×512)   favicon / PWA icon
 *   - apple-icon.png  (180×180)   Apple touch icon
 *
 * Real .png files (rather than Next.js metadata image routes) are used so
 * that a static export served from GitHub Pages returns the correct
 * image/png content-type — social crawlers reject extensionless assets.
 *
 * Uses `sharp` (bundled with Next.js) to rasterize inline SVG.
 *
 * The artwork follows the site's "Credential" design: Prussian ink ground,
 * the guilloche seal from src/components/Rosette.tsx, Archivo and Source
 * Serif 4. The text is pre-outlined into scripts/brand/og-text.json (see
 * scripts/brand/outline-text.mjs), so the images look the same on any build
 * machine, including containers with no fonts installed.
 */

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const outputDir = path.join(__dirname, "../public");
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const TEXT = JSON.parse(fs.readFileSync(path.join(__dirname, "brand", "og-text.json"), "utf8")).strings;

const INK = "#13233b";
const PAPER = "#eef2ee";
const MUTED = "#b4c0cb";
const SEAL = "#7ad6b6";

/* ----------------------------- guilloche seal ----------------------------- */
// Same geometry as src/components/Rosette.tsx, in a -200..200 box.

const fmt = (n) => String(Math.round(n * 100) / 100);

function rotatedEllipses(rx, ry, count) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const deg = (360 / count) * i;
    const rad = (deg * Math.PI) / 180;
    const x = rx * Math.cos(rad);
    const y = rx * Math.sin(rad);
    const arc = `A${rx} ${ry} ${fmt(deg)} 1 0`;
    d += `M${fmt(x)} ${fmt(y)}${arc} ${fmt(-x)} ${fmt(-y)}${arc} ${fmt(x)} ${fmt(y)}`;
  }
  return d;
}

function orbitingCircles(dist, r, count) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const rad = ((360 / count) * i * Math.PI) / 180;
    const cx = dist * Math.sin(rad);
    const cy = -dist * Math.cos(rad);
    const arc = `A${r} ${r} 0 1 0`;
    d += `M${fmt(cx + r)} ${fmt(cy)}${arc} ${fmt(cx - r)} ${fmt(cy)}${arc} ${fmt(cx + r)} ${fmt(cy)}`;
  }
  return d;
}

function rosette(cx, cy, scale, strokeWidth, opacity) {
  const w = strokeWidth / scale;
  return `<g transform="translate(${cx} ${cy}) scale(${scale})" fill="none" stroke="${SEAL}" stroke-opacity="${opacity}">
    <path d="${rotatedEllipses(192, 122, 96)}" stroke-width="${w}"/>
    <path d="${orbitingCircles(74, 44, 60)}" stroke-width="${w}"/>
    <path d="${rotatedEllipses(27, 9, 24)}" stroke-width="${w}"/>
    <circle r="198" stroke-width="${w * 1.8}"/>
    <circle r="194" stroke-width="${w}"/>
    <circle r="124" stroke-width="${w}"/>
    <circle r="2.5" fill="${SEAL}" stroke="none"/>
  </g>`;
}

/* ------------------------------- outlined text ----------------------------- */

/** An outlined string from og-text.json with its baseline at (x, y). */
function text(key, x, y, color, scale = 1) {
  const t = TEXT[key];
  const glyphs = t.layout.map(([g, gx]) => `<path transform="translate(${gx} 0)" d="${t.glyphs[g]}"/>`).join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${color}">${glyphs}</g>`;
}

/* --------------------------------- artwork --------------------------------- */

const ogSvg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${INK}"/>
  ${rosette(1098, 315, 1.5, 1.1, 0.5)}
  ${text("name", 80, 250, PAPER)}
  ${text("line1", 80, 338, PAPER)}
  ${text("line2", 80, 392, PAPER)}
  ${text("role", 80, 470, MUTED)}
  ${text("domain", 80, 556, SEAL)}
</svg>`;

function iconSvg(size) {
  const m = TEXT.monogram;
  const scale = (size * 0.46) / m.width;
  const x = (size - m.width * scale) / 2;
  const y = size / 2 + (m.capHeight * scale) / 2;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.2)}" fill="${INK}"/>
  ${rosette(size / 2, size / 2, (size * 0.47) / 200, Math.max(0.6, size / 400), 0.42)}
  ${text("monogram", x, y, PAPER, scale)}
</svg>`;
}

async function generate() {
  const targets = [
    { name: "og-image.png", svg: ogSvg },
    { name: "icon.png", svg: iconSvg(512) },
    { name: "apple-icon.png", svg: iconSvg(180) },
  ];

  for (const t of targets) {
    const outPath = path.join(outputDir, t.name);
    // A palette PNG keeps the fine lines crisp at a fraction of the size.
    await sharp(Buffer.from(t.svg)).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(outPath);
    console.log(`✅ Generated ${t.name}`);
  }
}

generate().catch((err) => {
  console.error("Failed to generate images:", err);
  process.exit(1);
});
