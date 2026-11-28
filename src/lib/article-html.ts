/**
 * Prepares a post's sanitized HTML for the article page, in one parse:
 *
 * - the footnotes become References (src/lib/references.ts);
 * - images that are not the post's own media (/blog-media/...) are dropped, with a paragraph they
 *   leave empty: the site's CSP blocks them anyway (some posts open with Microsoft's header logo),
 *   so they would show as a broken image and the post title repeated as alt text;
 * - a table whose header row starts with an empty cell has row labels in its first column: those
 *   cells become row headers (<th scope="row">), so every data cell has a header, and the empty
 *   corner becomes a data cell (an empty header cell names nothing);
 * - an image with a title (Markdown's ![alt](src "Caption")) gets that title as its caption: a
 *   paragraph holding only the image becomes a <figure> with a <figcaption>, and a figure (a
 *   diagram) without a caption gains one;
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
    corner.tagName = "td";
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

function isBlank(node: ElementContent | RootContent): boolean {
  return node.type === "comment" || (node.type === "text" && node.value.trim() === "");
}

/** Post media is served from this origin under /blog-media/; anything else is not part of the post. */
const POST_MEDIA = "/blog-media/";

function isOffsiteImage(node: ElementContent | RootContent): boolean {
  return node.type === "element" && node.tagName === "img" && !String(node.properties?.src ?? "").startsWith(POST_MEDIA);
}

/** Drops images that are not post media, and any paragraph that held nothing else. */
export function dropOffsiteImages(node: Root | Element): number {
  let dropped = 0;
  const keep = (child: RootContent | ElementContent): boolean => {
    if (isOffsiteImage(child)) {
      dropped += 1;
      return false;
    }
    if (child.type !== "element") return true;
    const inside = dropOffsiteImages(child);
    dropped += inside;
    // A paragraph that only held the dropped image(s) goes too.
    return !(inside > 0 && child.tagName === "p" && child.children.every(isBlank));
  };
  if (node.type === "root") node.children = node.children.filter(keep);
  else node.children = node.children.filter(keep);
  return dropped;
}

/**
 * Captions from image titles. The title text becomes the <figcaption> (as text: nothing is parsed)
 * and leaves the image, so it is not read twice. A paragraph holding only the image becomes the
 * figure; an image in a figure (a diagram) gets the caption at the figure's end, unless the figure
 * has one. An image inside running text keeps its title.
 */
export function captionImages(tree: Root): number {
  let captioned = 0;
  const visit = (parent: Root | Element) => {
    parent.children.forEach((child, index) => {
      if (child.type !== "element") return;
      const onlyImage = child.children.filter((node) => !isBlank(node));
      const image = onlyImage.length === 1 && isElement(onlyImage[0], "img") ? onlyImage[0] : undefined;
      const title = typeof image?.properties?.title === "string" ? image.properties.title.trim() : "";
      if (image && title && (child.tagName === "p" || child.tagName === "figure")) {
        const properties = { ...image.properties };
        delete properties.title;
        image.properties = properties;
        const figcaption: Element = {
          type: "element",
          tagName: "figcaption",
          properties: {},
          children: [{ type: "text", value: title }],
        };
        if (child.tagName === "p") {
          parent.children[index] = { type: "element", tagName: "figure", properties: {}, children: [image, figcaption] };
        } else if (!child.children.some((node) => isElement(node, "figcaption"))) {
          child.children.push(figcaption);
        }
        captioned += 1;
        return;
      }
      visit(child);
    });
  };
  visit(tree);
  return captioned;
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
  const changed =
    dropOffsiteImages(tree) + markRowHeaders(tree) + captionImages(tree) + lazyImages(tree) + references.length;
  return { body: changed > 0 ? serializeArticleHtml(tree) : html, references };
}
