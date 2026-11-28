#!/usr/bin/env node
/**
 * Builds public/resume.pdf from the site's own facts: src/lib/profile.ts and the apps in
 * src/lib/work.ts (scripts/resume/content.ts says what goes in, and nothing else is a source).
 * scripts/resume/template.ts lays it out for US Letter, Playwright's Chromium prints it, and
 * scripts/resume/pdf.ts replaces Chromium's metadata with the title, the author and the day the
 * facts were read. Run it whenever those facts change and commit the PDF: `npm test` checks the
 * committed PDF against them. The site build does not run it.
 *
 *   npm run build:resume                              the facts as of today (UTC)
 *   npm run build:resume -- --as-of 2026-11-28        as of another day (rebuilds that PDF exactly)
 *   npm run build:resume -- --out /tmp/resume.pdf     somewhere else
 *
 * Needs Chromium for playwright-core (a dev dependency), installed once with
 *   npx playwright-core install chromium-headless-shell
 *
 * The fonts are Inter 4.1 (SIL Open Font License) from scripts/resume/fonts, checked against the
 * SHA-256 in its manifest and embedded as subsets: never a system font, whose licence may not allow
 * it, and never one that depends on the machine. Nothing is fetched while the page prints. The same
 * facts, day, fonts and Chromium build give the same bytes.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { PERSON_NAME } from "../src/lib/profile.ts";
import { RESUME_TITLE, resumeContent } from "./resume/content.ts";
import { PdfDocument, pageFonts, pageTexts, pdfDate, withInfo } from "./resume/pdf.ts";
import { resumeHtml } from "./resume/template.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontsDir = path.join(root, "scripts", "resume", "fonts");
const USAGE = "usage: node scripts/build-resume.mjs [--as-of YYYY-MM-DD] [--out <file.pdf>]";
const LETTER = [0, 0, 612, 792];
const MAX_PAGES = 2;

function fail(message) {
  console.error(`[resume] ${message}`);
  process.exit(1);
}

/* Arguments ------------------------------------------------------------------------------------ */

let asOf = new Date().toISOString().slice(0, 10);
let out = path.join(root, "public", "resume.pdf");
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 1) {
  const [flag, inline] = args[i].split(/=(.*)/su);
  const value = inline ?? args[++i];
  if (value === undefined) fail(USAGE);
  if (flag === "--as-of") asOf = value;
  else if (flag === "--out") out = path.resolve(value);
  else fail(USAGE);
}
const on = new Date(`${asOf}T00:00:00Z`);
if (!/^\d{4}-\d{2}-\d{2}$/u.test(asOf) || Number.isNaN(on.getTime()) || on.toISOString().slice(0, 10) !== asOf) {
  fail(`--as-of must be a day (YYYY-MM-DD), not ${JSON.stringify(asOf)}`);
}

/* Fonts ---------------------------------------------------------------------------------------- */

const manifest = JSON.parse(fs.readFileSync(path.join(fontsDir, "manifest.json"), "utf8"));
const faces = manifest.faces.map((face) => {
  const data = fs.readFileSync(path.join(fontsDir, face.file));
  const digest = crypto.createHash("sha256").update(data).digest("hex");
  if (digest !== face.sha256) fail(`${face.file}: SHA-256 ${digest}, the manifest pins ${face.sha256}`);
  if (data.subarray(0, 4).toString("latin1") !== "wOF2") fail(`${face.file} is not WOFF2`);
  return {
    family: face.css_family,
    weight: face.weight,
    postscriptName: face.postscript_name,
    css:
      `@font-face { font-family: "${face.css_family}"; font-style: normal; font-weight: ${face.weight}; ` +
      `font-display: block; src: url(data:font/woff2;base64,${data.toString("base64")}) format("woff2"); }`,
  };
});

/* Print ---------------------------------------------------------------------------------------- */

const resume = resumeContent(on);
const html = resumeHtml(resume, RESUME_TITLE, faces.map((face) => face.css).join("\n"));

/** Prints the page with Chromium, nothing fetched; checks that every face loaded first. */
async function print(page) {
  await page.setContent(html, { waitUntil: "load" });
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].map((face) => `${face.family.replaceAll('"', "")} ${face.weight} ${face.status}`);
  });
  for (const face of faces) {
    if (!loaded.includes(`${face.family} ${face.weight} loaded`)) {
      throw new Error(`the face ${face.family} ${face.weight} did not load (or the page does not use it): ${loaded.join(", ")}`);
    }
  }
  return page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: false });
}

let browser;
try {
  // No name resolves: the page has nothing to fetch, and could not if it tried.
  browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND"] });
} catch (error) {
  fail(
    `Chromium did not start (${String(error?.message ?? error).split("\n")[0]}). ` +
      "Install it once with: npx playwright-core install chromium-headless-shell"
  );
}
const chromiumVersion = browser.version();
let raw;
try {
  const context = await browser.newContext({ offline: true });
  await context.route("**/*", (route) => route.abort());
  raw = await print(await context.newPage());
} catch (error) {
  console.error(`[resume] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
if (!raw) process.exit(1);

/* Finish and check ----------------------------------------------------------------------------- */

const pdf = withInfo(raw, { Title: RESUME_TITLE, Author: PERSON_NAME, CreationDate: pdfDate(on) });
const doc = new PdfDocument(pdf);
const pages = doc.pages().length;
if (pages > MAX_PAGES) fail(`the résumé runs to ${pages} pages; it must fit on ${MAX_PAGES}`);
if (doc.mediaBoxes().some((box) => box.join() !== LETTER.join())) fail(`a page is not US Letter: ${JSON.stringify(doc.mediaBoxes())}`);

const expectedFonts = new Set(faces.map((face) => face.postscriptName));
for (const font of pageFonts(doc)) {
  const name = font.baseFont.replace(/^[A-Z]{6}\+/u, "");
  if (!expectedFonts.has(name) || font.subtype !== "Type0" || font.descendant !== "CIDFontType2") {
    fail(`the PDF embeds ${font.baseFont} (${font.subtype}/${font.descendant ?? "-"}): only the Inter subsets may be embedded`);
  }
}

const text = pageTexts(doc).join("\n");
const unreadable = text.match(/[\uE000-\uF8FF\uFFFD]/gu);
if (unreadable) fail(`the text layer has ${unreadable.length} unreadable characters (Private Use Area or unmapped glyphs)`);
if (!text.includes(PERSON_NAME)) fail("the text layer does not contain the name");
const info = doc.info();
if (Object.keys(info).sort().join() !== "Author,CreationDate,Title" || info.Title !== RESUME_TITLE || info.Author !== PERSON_NAME) {
  fail(`unexpected metadata: ${JSON.stringify(info)}`);
}

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, pdf);
console.log(
  `[resume] ${out.startsWith(root + path.sep) ? path.relative(root, out) : out}: ${pages} ${pages === 1 ? "page" : "pages"}, ` +
    `${(pdf.length / 1024).toFixed(1)} KB, facts as of ${asOf} (Chromium ${chromiumVersion})`
);
