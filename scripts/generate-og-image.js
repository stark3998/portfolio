#!/usr/bin/env node

/**
 * Generates the site's social and branding images:
 *   - public/og-image.png    (1200×630)  Open Graph / X card
 *   - public/icon.png        (512×512)   PWA icon and favicon for browsers that take a PNG
 *   - public/apple-icon.png  (180×180)   Apple touch icon (full bleed: iOS rounds it)
 *   - public/feed-icon.png   (144×144)   the RSS channel image (RSS caps it at 144 wide)
 *   - src/app/favicon.ico    (16, 32, 48) the favicon file convention of the App Router
 *
 * Real .png files (rather than Next.js metadata image routes) are used so
 * that the site serves them with the correct image/png content-type and a
 * .png URL — social crawlers reject extensionless assets.
 *
 * Uses `sharp` (bundled with Next.js) to rasterize inline SVG.
 *
 * The artwork follows the site's light design (src/app/globals.css): white
 * paper on a mist ground, Prussian ink type and one seal green, and the
 * monogram in its ring of guilloche microprint (src/components/Monogram.tsx),
 * the design's one ornament. The text is pre-outlined into
 * scripts/brand/og-text.json (see scripts/brand/outline-text.mjs), so the
 * images look the same on any build machine, including containers with no
 * fonts installed.
 */

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const publicDir = path.join(__dirname, "../public");
const appDir = path.join(__dirname, "../src/app");
fs.mkdirSync(publicDir, { recursive: true });

const TEXT = JSON.parse(fs.readFileSync(path.join(__dirname, "brand", "og-text.json"), "utf8")).strings;

// The palette of src/app/globals.css.
const PAPER = "#ffffff";
const MIST = "#f4f6f5";
const RULE = "#e3e8e5";
const INK = "#13233b";
const INK_MUTED = "#556270";
const SEAL = "#0d6b58";
const SEAL_STRONG = "#0a5545";
const SEAL_WASH = "#e7f2ed";

/* ------------------------------- the monogram ------------------------------ */
// Same geometry as src/components/Monogram.tsx, in a -200..200 box: 36 rotated
// ellipses inside a ring, around a seal-wash disc with the initials.

const fmt = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? "0" : String(v);
};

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

const RING = rotatedEllipses(188, 132, 36);
/** The disc behind the initials: the same share of the ring as on the site (2.875rem of 4.25rem). */
const DISC_R = 135;

/** An outlined string from og-text.json with its baseline at (x, y). */
function text(key, x, y, color, scale = 1) {
  const t = TEXT[key];
  const glyphs = t.layout.map(([g, gx]) => `<path transform="translate(${gx} 0)" d="${t.glyphs[g]}"/>`).join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${color}">${glyphs}</g>`;
}

/**
 * The monogram centred on (cx, cy), `size` px across. `line` is the ring's stroke in px; the
 * initials' cap height is `caps` of the disc's diameter.
 */
function monogram(cx, cy, size, { line = 1, caps = 0.34, ring = true } = {}) {
  const s = size / 400;
  const m = TEXT.monogram;
  const capPx = DISC_R * 2 * caps;
  const k = capPx / m.capHeight;
  const w = (px) => fmt(px / s);
  return `<g transform="translate(${cx} ${cy}) scale(${fmt(s)})">
    ${
      ring
        ? `<path d="${RING}" fill="none" stroke="${SEAL}" stroke-opacity="0.55" stroke-width="${w(line)}"/>
    <circle r="197" fill="none" stroke="${SEAL}" stroke-opacity="0.75" stroke-width="${w(line * 1.8)}"/>`
        : ""
    }
    <circle r="${DISC_R}" fill="${SEAL_WASH}"/>
    ${text("monogram", fmt((-m.width * k) / 2), fmt(capPx / 2), SEAL_STRONG, fmt(k))}
  </g>`;
}

/* --------------------------------- artwork --------------------------------- */

// The social card: a white sheet on mist, like the site's cards. The name, one line on the work
// and the address on the left; the monogram on the right. No more text than that: the page's own
// title and description travel with the card.
const ogSvg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${MIST}"/>
  <rect x="28.5" y="28.5" width="1143" height="573" rx="30" fill="${PAPER}" stroke="${RULE}"/>
  ${monogram(902, 315, 404, { line: 1.15, caps: 0.26 })}
  ${text("name", 92, 228, INK)}
  ${text("line1", 94, 310, INK_MUTED)}
  ${text("line2", 94, 366, INK_MUTED)}
  <circle cx="101" cy="${481 - TEXT.domain.capHeight / 2}" r="5" fill="${SEAL}"/>
  ${text("domain", 118, 481, SEAL)}
</svg>`;

/** A square icon: the monogram on paper, full bleed or with rounded corners. */
function iconSvg(size, { rounded = false } = {}) {
  const radius = rounded ? Math.round(size * 0.22) : 0;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${PAPER}"/>
  ${monogram(size / 2, size / 2, size * 0.86, { line: Math.max(0.55, size / 420), caps: 0.36 })}
</svg>`;
}

/** The favicon sizes: too small for the microprint, so the disc fills the square with a seal rim. */
function faviconSvg(size) {
  const m = TEXT.monogram;
  const capPx = size * 0.36;
  const k = capPx / m.capHeight;
  const rim = Math.max(1, size / 24);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - rim / 2}" fill="${SEAL_WASH}" stroke="${SEAL}" stroke-width="${rim}"/>
  ${text("monogram", fmt((size - m.width * k) / 2), fmt(size / 2 + capPx / 2), SEAL_STRONG, fmt(k))}
</svg>`;
}

/** An .ico holding PNG images (Windows Vista and every current browser read these). */
function icoFile(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map(({ png }) => png)]);
}

async function generate() {
  const targets = [
    { file: path.join(publicDir, "og-image.png"), svg: ogSvg },
    { file: path.join(publicDir, "icon.png"), svg: iconSvg(512, { rounded: true }) },
    { file: path.join(publicDir, "apple-icon.png"), svg: iconSvg(180) },
    { file: path.join(publicDir, "feed-icon.png"), svg: iconSvg(144) },
  ];

  for (const t of targets) {
    // A palette PNG keeps the fine lines crisp at a fraction of the size.
    await sharp(Buffer.from(t.svg)).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(t.file);
    console.log(`✅ Generated ${path.relative(path.join(__dirname, ".."), t.file)}`);
  }

  const favicons = [];
  for (const size of [16, 32, 48]) {
    favicons.push({ size, png: await sharp(Buffer.from(faviconSvg(size))).png({ compressionLevel: 9 }).toBuffer() });
  }
  fs.writeFileSync(path.join(appDir, "favicon.ico"), icoFile(favicons));
  console.log("✅ Generated src/app/favicon.ico");
}

generate().catch((err) => {
  console.error("Failed to generate images:", err);
  process.exit(1);
});
