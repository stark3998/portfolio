/**
 * Build-time sanitizer for published-blogs `htmlContent`.
 *
 * The rehype-sanitize schema is generated from src/lib/sanitizer-profile.json, a pinned copy of the
 * Blog Writer contract that the server implements with nh3. Both sides therefore allow the same
 * tags, attributes and attribute values. `clobberPrefix` is '' (contract decision): heading ids
 * must stay equal to the ids in `toc`.
 *
 * Every document is sanitized here, v2 documents included (defense in depth), before any page
 * renders it. Legacy v1 documents (complete HTML pages produced by Blog Writer v1) first get a few
 * structural clean-ups so they survive the v2 allowlist: see `prepareLegacyDocument`.
 *
 * Runs in Node directly (scripts/sync-blog.ts, node:test), so imports carry explicit extensions.
 */
import type { Element, ElementContent, Root, RootContent } from "hast";
import rehypeParse from "rehype-parse";
import rehypeSanitize from "rehype-sanitize";
import type { Options as SanitizeSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import { unified } from "unified";
import type { TocEntry } from "./blog-types.ts";
import profileJson from "./sanitizer-profile.json" with { type: "json" };

export interface SanitizerProfile {
  version: number;
  tags: string[];
  attributes: Record<string, string[]>;
  classPatterns: Record<string, string>;
  idPatterns: Record<string, string>;
  urlPatterns: Record<string, string[]>;
  valuePatterns: Record<string, string>;
  styleValues: string[];
  forcedAttributes: Record<string, Record<string, string>>;
  linkRel: string;
  dropWithContent: string[];
  clobberPrefix: string;
}

/** The profile version this module implements. A newer profile fails the build (fail closed). */
export const SUPPORTED_PROFILE_VERSION = 1;

export const sanitizerProfile: SanitizerProfile = profileJson;

/** HTML attribute name -> hast property name, for every attribute the profile may allow. */
const PROPERTY_NAMES: Record<string, string> = {
  alt: "alt",
  checked: "checked",
  class: "className",
  "data-diagram": "dataDiagram",
  disabled: "disabled",
  height: "height",
  href: "href",
  id: "id",
  src: "src",
  start: "start",
  style: "style",
  title: "title",
  type: "type",
  width: "width",
};

/** Boolean attributes: hast stores them as `true`. */
const BOOLEAN_ATTRIBUTES = new Set(["checked", "disabled"]);

/** Free-text attributes: any value is allowed (the serializer escapes it). */
const FREE_TEXT_ATTRIBUTES = new Set(["alt", "title"]);

/**
 * Elements that may only appear inside one of these ancestors (as in rehype-sanitize's default
 * schema): outside them they are unwrapped instead of breaking out of their context.
 */
const ANCESTORS: Record<string, string[]> = {
  li: ["ol", "ul"],
  tbody: ["table"],
  td: ["table"],
  th: ["table"],
  thead: ["table"],
  tr: ["table"],
};

type PropertyDefinition = NonNullable<SanitizeSchema["attributes"]>[string][number];

function contractPattern(source: string): RegExp {
  // Contract patterns are ECMA-262 regular expressions with the u flag (no g/y: test() is stateless).
  return new RegExp(source, "u");
}

function propertyName(tag: string, attribute: string): string {
  const name = PROPERTY_NAMES[attribute];
  if (!name) {
    throw new Error(`sanitizer profile: no hast property is known for ${tag}[${attribute}]`);
  }
  return name;
}

function propertyDefinition(profile: SanitizerProfile, tag: string, attribute: string): PropertyDefinition {
  const property = propertyName(tag, attribute);
  if (attribute === "class" || attribute === "id") {
    const source = (attribute === "class" ? profile.classPatterns : profile.idPatterns)[tag];
    if (!source) {
      throw new Error(`sanitizer profile: ${tag}[${attribute}] is allowed without a value pattern`);
    }
    return [property, contractPattern(source)];
  }
  if (attribute === "href" || attribute === "src") {
    const sources = profile.urlPatterns[attribute];
    if (!sources?.length) {
      throw new Error(`sanitizer profile: no URL patterns for ${attribute}`);
    }
    return [property, ...sources.map(contractPattern)];
  }
  if (attribute === "style") {
    return [property, ...profile.styleValues];
  }
  const valuePattern = profile.valuePatterns[attribute];
  if (valuePattern) {
    return [property, contractPattern(valuePattern)];
  }
  if (BOOLEAN_ATTRIBUTES.has(attribute) || FREE_TEXT_ATTRIBUTES.has(attribute)) {
    return property;
  }
  throw new Error(`sanitizer profile: no value rule for ${tag}[${attribute}]`);
}

/** Generates the rehype-sanitize schema from the shared sanitizer profile. */
export function buildSanitizeSchema(profile: SanitizerProfile): SanitizeSchema {
  if (profile.version !== SUPPORTED_PROFILE_VERSION) {
    throw new Error(
      `sanitizer profile version ${profile.version} is not supported (this build implements ` +
        `version ${SUPPORTED_PROFILE_VERSION}): update src/lib/sanitize.ts together with the profile`
    );
  }
  if (profile.clobberPrefix !== "") {
    throw new Error("sanitizer profile: clobberPrefix must be '' (heading ids must equal toc ids)");
  }

  const attributes: Record<string, PropertyDefinition[]> = {};
  for (const [tag, names] of Object.entries(profile.attributes)) {
    attributes[tag] = names.map((name) => propertyDefinition(profile, tag, name));
  }

  // nh3 forces these values; rehype-sanitize adds them when missing after filtering, which is the
  // same thing here because each forced attribute is also limited to its forced value.
  const required: Record<string, Record<string, string | boolean | string[]>> = {};
  for (const [tag, forced] of Object.entries(profile.forcedAttributes)) {
    required[tag] = {};
    for (const [name, value] of Object.entries(forced)) {
      required[tag][propertyName(tag, name)] = BOOLEAN_ATTRIBUTES.has(name) ? true : value;
    }
  }
  // rel is never taken from the input (it is not in the allowlist), only added.
  required.a = { ...required.a, rel: profile.linkRel.split(" ") };

  return {
    allowComments: false,
    allowDoctypes: false,
    tagNames: [...profile.tags],
    attributes,
    required,
    strip: [...profile.dropWithContent],
    clobberPrefix: profile.clobberPrefix,
    clobber: [],
    // URL attributes are checked by the profile's value patterns above, not by scheme lists.
    protocols: {},
    ancestors: Object.fromEntries(
      Object.entries(ANCESTORS).filter(([tag]) => profile.tags.includes(tag))
    ),
  };
}

export const SANITIZE_SCHEMA: SanitizeSchema = buildSanitizeSchema(sanitizerProfile);

const fragmentParser = unified().use(rehypeParse, { fragment: true }).freeze();
const documentParser = unified().use(rehypeParse, { fragment: false }).freeze();
const sanitizer = unified().use(rehypeSanitize, SANITIZE_SCHEMA).freeze();
const serializer = unified()
  .use(rehypeStringify, { characterReferences: { useNamedReferences: true } })
  .freeze();

const MEDIA_PREFIX = "/blog-media/";
const HEADING_ID = contractPattern(sanitizerProfile.idPatterns.h2);

export interface RenderedArticle {
  /** Sanitized HTML fragment. */
  html: string;
  /** h2/h3 headings that carry an id, in document order. */
  headings: TocEntry[];
  /** Every img src and a href under /blog-media/ (they must be listed in assets). */
  mediaReferences: string[];
  /** The width attribute of the images under /blog-media/, by src (the first, if one is used twice). */
  imageWidths: Map<string, number>;
  /** Legacy clean-ups that changed the content (for the build log). */
  notes: string[];
}

export interface RenderOptions {
  /**
   * Legacy v1 document: a complete HTML page. Keep only its body, drop the v1 frontmatter banner
   * and images served by the v1 app, map h1/h5/h6 onto the allowed heading levels and give h2/h3
   * an id so the table of contents works.
   */
  legacy?: boolean;
}

/** Sanitizes `html` with the shared profile and returns the fragment plus what pages need from it. */
export function renderArticleHtml(html: string, options: RenderOptions = {}): RenderedArticle {
  const notes: string[] = [];
  let tree: Root;
  if (options.legacy) {
    tree = bodyContent(documentParser.parse(html));
    prepareLegacyDocument(tree, notes);
  } else {
    tree = fragmentParser.parse(html);
  }
  normalizeStyles(tree);
  const clean = sanitizer.runSync(tree) as Root;
  const { headings, mediaReferences, imageWidths } = finalize(clean);
  // A document-mode parse drops whitespace before the body content, so drop it here too: the
  // output then parses back to itself (sanitizing twice changes nothing).
  if (options.legacy) trimLeadingWhitespace(clean);
  return { html: String(serializer.stringify(clean)), headings, mediaReferences, imageWidths, notes };
}

/** Sanitizes an HTML fragment with the shared profile. */
export function sanitizeArticleHtml(html: string): string {
  return renderArticleHtml(html).html;
}

/* ------------------------------------------------------------------------------------------ */

type Parent = Root | Element;

function children(node: Parent): Array<RootContent | ElementContent> {
  return node.children;
}

function forEachElement(node: Parent, visit: (element: Element, parent: Parent) => void): void {
  for (const child of children(node)) {
    if (child.type === "element") {
      visit(child, node);
      forEachElement(child, visit);
    }
  }
}

/** Removes every element for which `drop` returns true (with its content). Returns the count. */
function removeElements(node: Parent, drop: (element: Element) => boolean): number {
  let removed = 0;
  const kept: Array<RootContent | ElementContent> = [];
  for (const child of children(node)) {
    if (child.type === "element" && drop(child)) {
      removed += 1;
      continue;
    }
    if (child.type === "element") {
      removed += removeElements(child, drop);
    }
    kept.push(child);
  }
  node.children = kept as typeof node.children;
  return removed;
}

function classList(element: Element): string[] {
  const value = element.properties.className;
  if (Array.isArray(value)) return value.map(String);
  return typeof value === "string" ? value.split(/\s+/u).filter(Boolean) : [];
}

function textContent(node: Parent): string {
  let text = "";
  for (const child of children(node)) {
    if (child.type === "text") text += child.value;
    else if (child.type === "element") text += textContent(child);
  }
  return text;
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

/** Compacts style values the way the server does (`text-align: center;` -> `text-align:center`). */
function normalizeStyles(tree: Root): void {
  forEachElement(tree, (element) => {
    const style = element.properties.style;
    if (typeof style === "string") {
      element.properties.style = style.replaceAll(" ", "").replace(/;+$/u, "").toLowerCase();
    }
  });
}

/** Keeps the children of <body> (document-mode parse of a legacy page). */
function bodyContent(tree: Root): Root {
  const html = tree.children.find(
    (child): child is Element => child.type === "element" && child.tagName === "html"
  );
  const body = html?.children.find(
    (child): child is Element => child.type === "element" && child.tagName === "body"
  );
  return { type: "root", children: body ? body.children : [] };
}

export function slugifyHeading(text: string): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
  return slug || "section";
}

function prepareLegacyDocument(tree: Root, notes: string[]): void {
  // Blog Writer v1 prepends a frontmatter banner (an h1 with the title, date, excerpt, tags) that
  // the old site hid with CSS. Unwrapped by the sanitizer it would show as loose text.
  const banners = removeElements(
    tree,
    (element) => element.tagName === "div" && classList(element).includes("frontmatter")
  );
  if (banners > 0) notes.push("removed the v1 frontmatter banner");

  // Images served by the v1 app (/api/images/...) do not exist on this site.
  const v1Images = removeElements(tree, (element) => {
    const src = element.properties.src;
    return element.tagName === "img" && typeof src === "string" && src.startsWith("/api/");
  });
  if (v1Images > 0) {
    notes.push(`dropped ${v1Images} image(s) served by the v1 app (/api/...)`);
    removeElements(tree, (element) => element.tagName === "p" && isBlank(element));
  }

  const usedIds = new Set<string>();
  forEachElement(tree, (element, parent) => {
    // The page title is the h1; h5/h6 are outside the dialect.
    if (element.tagName === "h1") element.tagName = "h2";
    else if (element.tagName === "h5" || element.tagName === "h6") element.tagName = "h4";

    // Python-Markdown codehilite blocks become the dialect's <pre class="highlight">.
    if (element.tagName === "pre") {
      const parentIsCodehilite =
        parent.type === "element" && parent.tagName === "div" && classList(parent).includes("codehilite");
      if (parentIsCodehilite || classList(element).includes("codehilite")) {
        element.properties.className = ["highlight"];
      }
    }

    if (element.tagName === "h2" || element.tagName === "h3") {
      const current = element.properties.id;
      let id =
        typeof current === "string" && HEADING_ID.test(current)
          ? current
          : slugifyHeading(collapseWhitespace(textContent(element)));
      if (usedIds.has(id)) {
        const base = id;
        let suffix = 1;
        while (usedIds.has(`${base}-${suffix}`)) suffix += 1;
        id = `${base}-${suffix}`;
      }
      usedIds.add(id);
      element.properties.id = id;
    }
  });
}

function trimLeadingWhitespace(tree: Root): void {
  while (tree.children.length > 0) {
    const first = tree.children[0];
    if (first.type !== "text") return;
    first.value = first.value.replace(/^[\t\n\f\r ]+/u, "");
    if (first.value) return;
    tree.children.shift();
  }
}

function isBlank(element: Element): boolean {
  return element.children.every((child) => child.type === "text" && child.value.trim() === "");
}

function finalize(tree: Root): { headings: TocEntry[]; mediaReferences: string[]; imageWidths: Map<string, number> } {
  // An <img> whose src the profile rejected shows nothing useful, nor does the paragraph it leaves.
  const images = removeElements(tree, (element) => element.tagName === "img" && typeof element.properties.src !== "string");
  if (images > 0) removeElements(tree, (element) => element.tagName === "p" && isBlank(element));

  const headings: TocEntry[] = [];
  const media = new Set<string>();
  const imageWidths = new Map<string, number>();
  forEachElement(tree, (element) => {
    const className = element.properties.className;
    if (Array.isArray(className) && className.length === 0) {
      delete element.properties.className;
    }
    if ((element.tagName === "h2" || element.tagName === "h3") && typeof element.properties.id === "string") {
      headings.push({
        id: element.properties.id,
        text: collapseWhitespace(textContent(element)),
        level: element.tagName === "h2" ? 2 : 3,
      });
    }
    const reference =
      element.tagName === "img" ? element.properties.src : element.tagName === "a" ? element.properties.href : undefined;
    if (typeof reference === "string" && reference.startsWith(MEDIA_PREFIX)) {
      media.add(reference);
      // The profile allows only whole numbers here (hast parses them to numbers).
      const width = element.tagName === "img" ? Number(element.properties.width) : Number.NaN;
      if (Number.isInteger(width) && width > 0 && !imageWidths.has(reference)) imageWidths.set(reference, width);
    }
  });
  return { headings, mediaReferences: [...media], imageWidths };
}
