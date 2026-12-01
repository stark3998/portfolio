/**
 * Article references: Blog Writer ends a post's HTML with its footnotes (markdown-it-footnote's
 * <hr class="footnotes-sep"><section class="footnotes"><ol>…</ol></section>). The article page
 * lifts that section out of the sanitized HTML and renders it as a "References" list it controls:
 * each entry's title, domain and, for learn.microsoft.com, a Microsoft Learn badge.
 *
 * Each footnote item is "[Publisher. ]<em>Title</em>[, detail]. <a href=URL>domain</a> ↩︎…":
 * everything is read from the (already sanitized) tree as text and URLs, never as markup. The
 * entries keep their ids (fn1, fn2, …) and their links back to the text (#fnref1, …), so the
 * citation markers keep working. If the section is missing or not in that shape, the HTML is
 * returned unchanged and globals.css styles the footnotes where they are. Most articles also end
 * with a "References" heading of their own, over a reading list: the footnotes are then "Sources
 * cited" (referencesSection).
 *
 * Pure and synchronous: unit tested in test/references.test.ts. Runs in Node directly too, so
 * imports carry explicit extensions.
 */
import type { Element, ElementContent, Root, RootContent } from "hast";
import rehypeParse from "rehype-parse";
import rehypeStringify from "rehype-stringify";
import { unified } from "unified";
import type { TocEntry } from "./blog-types.ts";
import { sourceTitle } from "./sources.ts";

export interface Reference {
  /** The footnote's id, which the citation markers link to: "fn4". */
  id: string;
  /** The footnote number, as the markers show it. */
  number: number;
  title: string;
  /** The source, when the footnote links one (http or https only). */
  url?: string;
  /** The source's host without "www.": learn.microsoft.com. */
  domain?: string;
  /** Who published it, when the footnote says: "Microsoft", "NIST". */
  publisher?: string;
  /** Anything after the title, such as a date: "January 2023". */
  detail?: string;
  /** A Microsoft Learn page. */
  learn: boolean;
  /** Ids of the citation markers in the text that point here, in order: ["fnref4", "fnref4:1"]. */
  backrefs: string[];
}

export interface ArticleParts {
  /** The article HTML without the footnotes section (unchanged when there is none). */
  body: string;
  references: Reference[];
}

// Same serializer settings as src/lib/sanitize.ts, so the body serializes exactly as sanitized.
const parser = unified().use(rehypeParse, { fragment: true }).freeze();
const serializer = unified()
  .use(rehypeStringify, { characterReferences: { useNamedReferences: true } })
  .freeze();

const LEARN_HOST = "learn.microsoft.com";

function hasClass(node: Element, name: string): boolean {
  const value = node.properties?.className;
  return Array.isArray(value) ? value.includes(name) : value === name;
}

function isElement(node: RootContent | ElementContent | undefined, tag?: string): node is Element {
  return node?.type === "element" && (tag === undefined || node.tagName === tag);
}

function textOf(node: RootContent | ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function isWhitespace(node: RootContent): boolean {
  return node.type === "text" && node.value.trim() === "";
}

function httpUrl(value: unknown): URL | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url : undefined;
  } catch {
    return undefined;
  }
}

/** "Microsoft. " -> "Microsoft"; ", January 2023. " -> "January 2023". */
function tidy(text: string): string | undefined {
  const value = text
    .replace(/\s+/gu, " ")
    .replace(/^[\s,.;:]+|[\s,.;:]+$/gu, "")
    .trim();
  return value === "" ? undefined : value;
}

function readItem(item: Element, index: number): Reference | undefined {
  const id = typeof item.properties?.id === "string" ? item.properties.id : undefined;
  if (!id) return undefined;
  const number = Number(/^fn(\d+)$/u.exec(id)?.[1] ?? index + 1);
  // The item's content is one paragraph; read the item itself if it is not.
  const content = item.children.find((child) => isElement(child, "p")) ?? item;
  const children = (content as Element).children;

  let before = "";
  let title: string | undefined;
  let after = "";
  let url: URL | undefined;
  const backrefs: string[] = [];
  for (const child of children) {
    if (isElement(child, "a") && hasClass(child, "footnote-backref")) {
      const href = child.properties?.href;
      if (typeof href === "string" && href.startsWith("#") && href.length > 1) backrefs.push(href.slice(1));
      continue;
    }
    if (isElement(child, "a")) {
      url ??= httpUrl(child.properties?.href);
      continue;
    }
    if (title === undefined && isElement(child, "em")) {
      title = textOf(child);
      continue;
    }
    if (url) continue; // text after the source link (spaces between back-links)
    if (title === undefined) before += textOf(child);
    else after += textOf(child);
  }

  // No <em> title: the item's own text is the title.
  title = tidy(title ?? before);
  if (title === undefined) return undefined;
  const publisher = title === tidy(before) ? undefined : tidy(before);
  const domain = url?.hostname.replace(/^www\./u, "");
  const learn = url?.hostname === LEARN_HOST;
  title = sourceTitle(title, url?.href);

  return {
    id,
    number,
    title,
    ...(url ? { url: url.href, domain } : {}),
    ...(publisher ? { publisher } : {}),
    ...(tidy(after) ? { detail: tidy(after) } : {}),
    learn,
    backrefs,
  };
}

/**
 * Takes the references out of a parsed fragment: the footnotes section at its top level (Blog
 * Writer puts it last) and the separator before it are removed, and their entries returned. A
 * fragment without footnotes, or with footnotes in another shape, is left as it is.
 */
export function extractReferences(tree: Root): Reference[] {
  const index = tree.children.findIndex((node) => isElement(node, "section") && hasClass(node, "footnotes"));
  if (index < 0) return [];
  const section = tree.children[index] as Element;
  const list = section.children.find((child) => isElement(child, "ol"));
  const items = list ? list.children.filter((child): child is Element => isElement(child, "li")) : [];
  const references = items
    .map((item, i) => readItem(item, i))
    .filter((reference): reference is Reference => reference !== undefined);
  if (references.length === 0 || references.length !== items.length) return [];

  // Remove the section and the <hr class="footnotes-sep"> before it (with the whitespace between).
  let start = index;
  while (start > 0 && isWhitespace(tree.children[start - 1])) start -= 1;
  const previous = tree.children[start - 1];
  if (isElement(previous, "hr") && hasClass(previous, "footnotes-sep")) start -= 1;
  else start = index;
  tree.children.splice(start, index - start + 1);
  while (tree.children.length > 0 && isWhitespace(tree.children[tree.children.length - 1])) tree.children.pop();
  return references;
}

/** Parses sanitized article HTML (a fragment), as src/lib/sanitize.ts produced it. */
export function parseArticleHtml(html: string): Root {
  return parser.parse(html);
}

/** Serializes a fragment exactly as src/lib/sanitize.ts does. */
export function serializeArticleHtml(tree: Root): string {
  return String(serializer.stringify(tree));
}

/** Splits sanitized article HTML into the body and its references (see extractReferences). */
export function splitReferences(html: string): ArticleParts {
  if (!html.includes("footnotes")) return { body: html, references: [] };
  const tree = parseArticleHtml(html);
  const references = extractReferences(tree);
  if (references.length === 0) return { body: html, references: [] };
  return { body: serializeArticleHtml(tree), references };
}

/** Where the article page lists the footnotes, and what it calls them. */
export interface ReferencesSection {
  /** The section's id: the "N sources" link points at it. */
  id: string;
  /** The section's heading. */
  title: string;
  /** The article's table of contents, with an entry for the section when it gets one. */
  toc: TocEntry[];
}

/**
 * The footnotes' section: "References" (#references), last in the table of contents. When the
 * article has a "References" heading of its own (its reading list), the footnotes are "Sources
 * cited" (#sources) instead, so the page never shows two "References" sections or one id twice, and
 * the table of contents keeps the article's own entry without a second one. The article's headings
 * are the only ids in its HTML that can clash (the sanitizer allows free ids on h2 and h3 only, and
 * `toc` lists every one). `count` is the number of footnotes: with none, nothing is added.
 */
export function referencesSection(toc: TocEntry[], count: number): ReferencesSection {
  const ids = new Set(toc.map((entry) => entry.id));
  if (!ids.has("references")) {
    return {
      id: "references",
      title: "References",
      toc: count > 0 ? [...toc, { id: "references", text: "References", level: 2 }] : toc,
    };
  }
  // A "Sources" heading in the article too: the next id that is free.
  let id = "sources";
  for (let n = 2; ids.has(id); n += 1) id = `sources-${n}`;
  return { id, title: "Sources cited", toc };
}
