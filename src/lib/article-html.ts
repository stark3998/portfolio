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
 * - an image whose src is a full-size master with width variants (the post's imageVariants, from
 *   its assets) gets their srcset and the column's sizes, so a phone loads a phone-sized file;
 * - a diagram wider than the column scrolls sideways in a focusable region, at a readable scale,
 *   with a "View full size" link to the SVG;
 * - images in the body load lazily (they all sit below the hero);
 * - a checklist's read-only checkboxes become boxes drawn in CSS, hidden from assistive technology
 *   (a ticked one says "Checked" in visually hidden text);
 * - each citation marker shows its source's number, [2], never markdown-it's [2:1], and is named
 *   "Reference 2";
 * - each table scrolls sideways in a focusable region named after the heading above it, which is
 *   also its visually hidden caption, and each code block is a focusable region, "Code sample <n>".
 *
 * Everything else is serialized exactly as sanitized. Only elements the sanitizer let through are
 * touched, and only with attributes and wrappers set here (the sanitizer profile is unchanged).
 * Everything is done on the parsed tree, never with regular expressions over the HTML, which text in
 * an attribute (an alt text, a heading's name in a region's label) could mislead; post-display.ts's
 * prepareScrollers stands in for the regions only when this pass fails. Each step leaves what it
 * already prepared as it is, so preparing twice changes nothing. Unit tested in
 * test/references.test.ts.
 */
import type { Element, ElementContent, Root, RootContent } from "hast";
import type { ImageVariant } from "./blog-types.ts";
import { srcSetOf } from "./post-display.ts";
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

/**
 * The width a body image is shown at, for the browser's pick from its srcset: the article's measure
 * (.blog-content, 42rem) from tablets up, the screen less the page's padding below.
 */
export const ARTICLE_IMAGE_SIZES = "(min-width: 768px) 42rem, calc(100vw - 2.5rem)";

/**
 * srcset and sizes for each image whose src is a master with width variants. The src stays the
 * master: it is what a browser without srcset shows, and the widest candidate.
 */
export function responsiveImages(tree: Root, imageVariants: ReadonlyMap<string, ImageVariant[]> | undefined): number {
  if (!imageVariants?.size) return 0;
  let count = 0;
  for (const image of elements(tree, "img")) {
    const src = image.properties.src;
    const srcSet = typeof src === "string" ? srcSetOf(imageVariants.get(src)) : undefined;
    if (!srcSet) continue;
    // Strings, not lists: hast would join a list with spaces.
    image.properties = { ...image.properties, srcSet, sizes: ARTICLE_IMAGE_SIZES };
    count += 1;
  }
  return count;
}

/**
 * The room a diagram has in the article column at its widest: .blog-content's 42rem at the default
 * 16 px, less the diagram figure's 1rem padding and 1 px border on each side (globals.css).
 */
export const DIAGRAM_ROOM_PX = 672 - 2 * (16 + 1);

/**
 * The smallest scale a wide diagram is shown at. Blog Writer draws article diagrams with 16 px
 * labels, so they stay at least 11 px; a screen too narrow for that scrolls instead.
 */
export const DIAGRAM_MIN_SCALE = 0.7;

/**
 * The narrowest a wide diagram is drawn: DIAGRAM_MIN_SCALE of its width. One that would then
 * overflow its figure on a wide screen by less than 15% is fitted to the figure there instead (its
 * labels still about 10 px) rather than hiding a few pixels behind a scroll; it still scrolls on a
 * phone.
 */
export function diagramMinWidth(width: number): number {
  const readable = Math.round(width * DIAGRAM_MIN_SCALE);
  return readable > DIAGRAM_ROOM_PX && readable <= DIAGRAM_ROOM_PX * 1.15 ? DIAGRAM_ROOM_PX : readable;
}

function hasClass(element: Element, name: string): boolean {
  const value = element.properties.className;
  return Array.isArray(value) && value.includes(name);
}

/**
 * A diagram (Blog Writer's <figure class="mermaid">) whose image is wider than the column's room
 * for it: shrunk to fit, a wide flowchart's labels become unreadable on a phone. The image goes in
 * a focusable region named "Diagram <n>" (its place among the post's diagrams) that scrolls
 * sideways, like a table (scrollTables), and is never drawn narrower than diagramMinWidth
 * (--diagram-min-width, globals.css). A "View full size" link to the SVG follows the region; a
 * caption stays the figure's last child.
 */
export function scrollWideDiagrams(tree: Root): number {
  let diagrams = 0;
  let wrapped = 0;
  for (const figure of elements(tree, "figure")) {
    if (!hasClass(figure, "mermaid")) continue;
    diagrams += 1;
    const index = figure.children.findIndex((child) => isElement(child, "img"));
    const image = figure.children[index];
    if (!isElement(image, "img")) continue;
    const src = image.properties.src;
    const width = Number(image.properties.width);
    if (typeof src !== "string" || !(width > DIAGRAM_ROOM_PX)) continue;
    image.properties = { ...image.properties, style: `--diagram-min-width:${diagramMinWidth(width)}px` };
    const region: Element = {
      type: "element",
      tagName: "div",
      properties: { className: ["diagram-scroll"], tabIndex: 0, role: "region", ariaLabel: `Diagram ${diagrams}` },
      children: [image],
    };
    const fullSize: Element = {
      type: "element",
      tagName: "a",
      properties: { className: ["diagram-full"], href: src },
      children: [
        { type: "text", value: "View full size" },
        {
          type: "element",
          tagName: "span",
          properties: { className: ["sr-only"] },
          children: [{ type: "text", value: ` of diagram ${diagrams}` }],
        },
      ],
    };
    figure.children.splice(index, 1, region, fullSize);
    wrapped += 1;
  }
  return wrapped;
}

/** Body images load lazily and decode off the main thread. */
export function lazyImages(tree: Root): number {
  const images = elements(tree, "img");
  for (const image of images) {
    image.properties = { ...image.properties, loading: "lazy", decoding: "async" };
  }
  return images.length;
}

/** Text for screen readers only (the sr-only utility). */
function visuallyHidden(value: string): Element {
  return { type: "element", tagName: "span", properties: { className: ["sr-only"] }, children: [{ type: "text", value }] };
}

/** What a ticked checklist item says before its text, to a screen reader. */
export const CHECKED_TEXT = "Checked: ";

/**
 * Checklists. Blog Writer renders a Markdown task list item ("- [x] Done") with a disabled
 * checkbox: a form control nobody can operate, without a name (WCAG 1.3.1 and 4.1.2), announced as
 * an unavailable checkbox before every item. Each becomes a box drawn in CSS (.task-box,
 * globals.css) and hidden from assistive technology; a ticked one is .task-box-checked, followed by
 * CHECKED_TEXT as visually hidden text, so its state still reads. The items stay a list:
 * role="list" keeps them one in Safari, which drops the role of a list drawn without bullets.
 */
export function taskListBoxes(tree: Root): number {
  let changed = 0;
  const visit = (parent: Root | Element) => {
    for (let index = 0; index < parent.children.length; index += 1) {
      const child = parent.children[index];
      if (child.type !== "element") continue;
      if (child.tagName === "input" && child.properties.type === "checkbox") {
        const checked = Boolean(child.properties.checked);
        const box: Element = {
          type: "element",
          tagName: "span",
          properties: { className: checked ? ["task-box", "task-box-checked"] : ["task-box"], ariaHidden: "true" },
          children: [],
        };
        const replacement = checked ? [box, visuallyHidden(CHECKED_TEXT)] : [box];
        parent.children.splice(index, 1, ...replacement);
        index += replacement.length - 1;
        changed += 1;
        continue;
      }
      if (child.tagName === "ul" && hasClass(child, "contains-task-list") && child.properties.role !== "list") {
        child.properties = { ...child.properties, role: "list" };
        changed += 1;
      }
      visit(child);
    }
  };
  visit(tree);
  return changed;
}

/**
 * Citation markers. markdown-it's footnote plugin captions the second citation of footnote 2
 * "[2:1]", a label the References list (sources numbered 1 to n, each with a back-link per
 * citation: a, b, c) never shows. Every marker shows its source's number, [2], and is named
 * "Reference 2"; its href and id (#fn2, fnref2:1) stay as they are, so each back-link still returns to
 * its own marker.
 */
export function labelCitations(tree: Root): number {
  let changed = 0;
  for (const sup of elements(tree, "sup")) {
    if (!hasClass(sup, "footnote-ref")) continue;
    for (const link of sup.children) {
      if (!isElement(link, "a")) continue;
      const digits = /^#fn(\d+)$/u.exec(String(link.properties.href ?? ""))?.[1];
      if (digits === undefined) continue;
      const number = Number(digits);
      const label = `[${number}]`;
      const name = `Reference ${number}`;
      if (link.properties.ariaLabel === name && link.children.length === 1 && text(link) === label) continue;
      link.properties = { ...link.properties, ariaLabel: name };
      link.children = [{ type: "text", value: label }];
      changed += 1;
    }
  }
  return changed;
}

const HEADING = /^h[1-6]$/u;

/**
 * Tables scroll sideways in a focusable region (.table-scroll, globals.css), so a wide one never
 * widens the page and a keyboard can scroll it (Safari does not focus a scrolling area on its own).
 * The region is named after the nearest heading above the table, "Table: Threat model", numbered
 * when that name would serve several tables ("Table 1: Results", "Table 2: Results"); a table above
 * the first heading is "Table <n>", its place among the post's tables. A table named after a
 * heading gets the name as a visually hidden caption too, which names the table itself, unless it
 * has a caption (the sanitizer allows none; a bare number would name nothing). A table already in a
 * region (prepared before) keeps it.
 */
/** ``element`` without its citation markers (sup.footnote-ref), so a heading names a table by its words. */
function withoutCitations(element: Element): Element {
  const children = element.children
    .filter((child) => !(child.type === "element" && child.tagName === "sup" && hasClass(child, "footnote-ref")))
    .map((child) => (child.type === "element" ? withoutCitations(child) : child));
  return { ...element, children };
}

export function scrollTables(tree: Root): number {
  const tables: { table: Element; parent: Root | Element; heading?: string }[] = [];
  let heading: string | undefined;
  const visit = (parent: Root | Element) => {
    for (const child of parent.children) {
      if (child.type !== "element") continue;
      if (HEADING.test(child.tagName)) {
        heading = text(withoutCitations(child)).replace(/\s+/gu, " ").trim() || undefined;
        continue;
      }
      if (child.tagName === "table") tables.push({ table: child, parent, heading });
      visit(child);
    }
  };
  visit(tree);

  const perHeading = new Map<string, number>();
  for (const { heading: name } of tables) if (name) perHeading.set(name, (perHeading.get(name) ?? 0) + 1);
  const numbered = new Map<string, number>();
  let changed = 0;
  tables.forEach(({ table, parent, heading: name }, index) => {
    let label = `Table ${index + 1}`;
    if (name) {
      const nth = (numbered.get(name) ?? 0) + 1;
      numbered.set(name, nth);
      label = (perHeading.get(name) ?? 0) > 1 ? `Table ${nth}: ${name}` : `Table: ${name}`;
    }
    const region = { className: ["table-scroll"], tabIndex: 0, role: "region", ariaLabel: label };
    if (parent.type === "element" && parent.tagName === "div" && hasClass(parent, "table-scroll")) {
      if (parent.properties.ariaLabel !== label) {
        parent.properties = { ...parent.properties, ...region };
        changed += 1;
      }
    } else {
      parent.children[parent.children.indexOf(table)] = { type: "element", tagName: "div", properties: region, children: [table] };
      changed += 1;
    }
    if (name && !table.children.some((child) => isElement(child, "caption"))) {
      table.children.unshift({
        type: "element",
        tagName: "caption",
        properties: { className: ["sr-only"] },
        children: [{ type: "text", value: label }],
      });
      changed += 1;
    }
  });
  return changed;
}

/**
 * Code blocks scroll sideways too (globals.css): each <pre> becomes focusable, a region named "Code
 * sample <n>" (its place among the post's code blocks). Chrome and Firefox make scrollable areas
 * focusable on their own; Safari does not. A code block with a role (prepared before) keeps it.
 */
export function scrollCode(tree: Root): number {
  let changed = 0;
  elements(tree, "pre").forEach((pre, index) => {
    if (pre.properties.role !== undefined) return;
    pre.properties = { tabIndex: 0, role: "region", ariaLabel: `Code sample ${index + 1}`, ...pre.properties };
    changed += 1;
  });
  return changed;
}

export interface ArticleHtmlOptions {
  /** The post's images with width variants (BlogPostMeta.imageVariants): their srcsets. */
  imageVariants?: ReadonlyMap<string, ImageVariant[]>;
}

/** HTML with something to prepare: footnotes and their markers, tables, images, checklists, code. */
const PREPARED = /footnote|<(?:table|img|input|pre)\b/u;

export function prepareArticleHtml(html: string, options: ArticleHtmlOptions = {}): ArticleParts {
  if (!PREPARED.test(html)) return { body: html, references: [] };
  const tree = parseArticleHtml(html);
  const references = html.includes("footnotes") ? extractReferences(tree) : [];
  const changed =
    dropOffsiteImages(tree) +
    markRowHeaders(tree) +
    captionImages(tree) +
    responsiveImages(tree, options.imageVariants) +
    lazyImages(tree) +
    scrollWideDiagrams(tree) +
    taskListBoxes(tree) +
    labelCitations(tree) +
    scrollTables(tree) +
    scrollCode(tree) +
    references.length;
  return { body: changed > 0 ? serializeArticleHtml(tree) : html, references };
}
