/**
 * Prepares a post's sanitized HTML for the article page, in one parse:
 *
 * - the footnotes become References (src/lib/references.ts);
 * - a table whose header row starts with an empty cell has row labels in its first column: those
 *   cells become row headers (<th scope="row">), so every data cell has a header;
 * - images in the body load lazily (they all sit below the hero).
 *
 * Everything else is serialized exactly as sanitized. Only elements the sanitizer let through are
 * touched, and only with attributes set here. Unit tested in test/references.test.ts.
 */
import type { Element, ElementContent, Root, RootContent } from "hast";
import { extractReferences, parseArticleHtml, serializeArticleHtml, type ArticleParts } from "./references.ts";

function isElement(node: RootContent | ElementContent | undefined, tag: string): node is Element {
  return node?.type === "element" && node.tagName === tag;
}

function elements(node: Root | Element, tag: string, found: Element[] = []): Element[] {
  for (const child of node.children) {
    if (child.type !== "element") continue;
    if (child.tagName === tag) found.push(child);
    elements(child, tag, found);
  }
  return found;
}

function text(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(text).join("");
  return "";
}

function rows(section: Element | undefined): Element[] {
  return section ? section.children.filter((child): child is Element => isElement(child, "tr")) : [];
}

function cells(row: Element): Element[] {
  return row.children.filter((child): child is Element => isElement(child, "td") || isElement(child, "th"));
}

/** First-column row headers for tables whose header row starts with an empty cell. */
export function markRowHeaders(tree: Root): number {
  let marked = 0;
  for (const table of elements(tree, "table")) {
    const head = table.children.find((child): child is Element => isElement(child, "thead"));
    const headerRow = rows(head)[0];
    const corner = headerRow ? cells(headerRow)[0] : undefined;
    if (!corner || !isElement(corner, "th") || text(corner).trim() !== "") continue;
    for (const body of table.children.filter((child): child is Element => isElement(child, "tbody"))) {
      for (const row of rows(body)) {
        const first = cells(row)[0];
        if (first && first.tagName === "td") {
          first.tagName = "th";
          first.properties = { ...first.properties, scope: "row" };
          marked += 1;
        }
      }
    }
  }
  return marked;
}

/** Body images load lazily and decode off the main thread. */
export function lazyImages(tree: Root): number {
  const images = elements(tree, "img");
  for (const image of images) {
    image.properties = { ...image.properties, loading: "lazy", decoding: "async" };
  }
  return images.length;
}

export function prepareArticleHtml(html: string): ArticleParts {
  const hasFootnotes = html.includes("footnotes");
  if (!hasFootnotes && !html.includes("<table") && !html.includes("<img")) return { body: html, references: [] };
  const tree = parseArticleHtml(html);
  const references = hasFootnotes ? extractReferences(tree) : [];
  const changed = markRowHeaders(tree) + lazyImages(tree) + references.length;
  return { body: changed > 0 ? serializeArticleHtml(tree) : html, references };
}
