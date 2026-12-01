/**
 * References (src/lib/references.ts, src/lib/article-html.ts): the article page lifts Blog Writer's
 * footnotes out of the sanitized HTML and renders them as a References list. The body must stay exactly as sanitized,
 * the ids the citation markers point at must survive, and anything unexpected leaves the HTML alone. An article with
 * a "References" heading of its own gets its footnotes as "Sources cited": one References section, no id twice.
 * The same pass gives images their srcsets and lets wide diagrams scroll.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { ARTICLE_IMAGE_SIZES, DIAGRAM_ROOM_PX, diagramMinWidth, prepareArticleHtml } from "../src/lib/article-html.ts";
import { GENERIC_DIAGRAM_ALT, processDocument } from "../src/lib/blog-normalize.ts";
import type { TocEntry } from "../src/lib/blog-types.ts";
import { referencesSection, splitReferences } from "../src/lib/references.ts";
import { sanitizeArticleHtml } from "../src/lib/sanitize.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const documents = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/blog/documents.json"), "utf8")) as Array<{
  id: string;
  htmlContent?: string;
}>;
const fixture = sanitizeArticleHtml(documents.find((doc) => doc.id === "least-privilege-tool-calls-for-ai-agents")!.htmlContent!);

const FOOTNOTES = `<p>Text<sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup> and more<sup class="footnote-ref"><a href="#fn2" id="fnref2">[2]</a></sup><sup class="footnote-ref"><a href="#fn2" id="fnref2:1">[2:1]</a></sup>.</p>
<hr class="footnotes-sep">
<section class="footnotes">
<ol class="footnotes-list">
<li id="fn1" class="footnote-item"><p>Microsoft. <em>Agent identity blueprints in Microsoft Entra Agent ID | Microsoft Learn</em>. <a href="https://learn.microsoft.com/en-us/entra/agent-id/agent-blueprint" rel="noopener noreferrer">learn.microsoft.com</a> <a href="#fnref1" class="footnote-backref" rel="noopener noreferrer">↩︎</a></p>
</li>
<li id="fn2" class="footnote-item"><p>NIST. <em>AI RMF 1.0</em>, January 2023. <a href="https://www.nist.gov/itl/ai-risk-management-framework" rel="noopener noreferrer">nist.gov</a> <a href="#fnref2" class="footnote-backref" rel="noopener noreferrer">↩︎</a> <a href="#fnref2:1" class="footnote-backref" rel="noopener noreferrer">↩︎</a></p>
</li>
</ol>
</section>
`;

describe("splitReferences", () => {
  test("reads each footnote's title, source, domain and publisher", () => {
    const { references } = splitReferences(FOOTNOTES);
    assert.deepEqual(references, [
      {
        id: "fn1",
        number: 1,
        title: "Agent identity blueprints in Microsoft Entra Agent ID",
        url: "https://learn.microsoft.com/en-us/entra/agent-id/agent-blueprint",
        domain: "learn.microsoft.com",
        publisher: "Microsoft",
        learn: true,
        backrefs: ["fnref1"],
      },
      {
        id: "fn2",
        number: 2,
        title: "AI RMF 1.0",
        url: "https://www.nist.gov/itl/ai-risk-management-framework",
        domain: "nist.gov",
        publisher: "NIST",
        detail: "January 2023",
        learn: false,
        backrefs: ["fnref2", "fnref2:1"],
      },
    ]);
  });

  test("removes the separator and the section, and keeps the citation markers", () => {
    const { body } = splitReferences(FOOTNOTES);
    assert.doesNotMatch(body, /footnotes/u);
    assert.doesNotMatch(body, /<hr/u);
    assert.match(body, /href="#fn1" id="fnref1"/u);
    assert.match(body, /id="fnref2:1"/u);
  });

  test("leaves the sanitized body byte for byte as it was (the fixture post)", () => {
    const { body, references } = splitReferences(fixture);
    assert.equal(references.length, 6);
    const cut = fixture.indexOf('<hr class="footnotes-sep">');
    assert.ok(cut > 0);
    assert.equal(body, fixture.slice(0, cut).trimEnd());
    assert.deepEqual(
      references.map((ref) => ref.domain),
      ["genai.owasp.org", "nist.gov", "atlas.mitre.org", "learn.microsoft.com", "cisa.gov", "modelcontextprotocol.io"],
    );
    assert.deepEqual(
      references.filter((ref) => ref.learn).map((ref) => ref.title),
      ["Workload identity federation"],
    );
  });

  test("passes HTML without footnotes through untouched", () => {
    const html = "<p>No sources here.</p>";
    assert.deepEqual(splitReferences(html), { body: html, references: [] });
  });

  test("keeps footnotes it cannot read in place", () => {
    const html = '<p>x</p>\n<section class="footnotes"><ol><li><p>no id</p></li></ol></section>';
    assert.deepEqual(splitReferences(html), { body: html, references: [] });
  });

  test("a title that is only the host becomes the page's title; a trailing ellipsis goes", () => {
    const html =
      '<p>x</p><section class="footnotes"><ol>' +
      '<li id="fn1"><p><em>news.microsoft.com</em>. <a href="https://news.microsoft.com/events/ignite/2026/book-of-news/">news.microsoft.com</a> <a href="#fnref1" class="footnote-backref">↩︎</a></p></li>' +
      '<li id="fn2"><p><em>Secure an MCP server - Microsoft Entra Agent ID ...</em>. <a href="https://learn.microsoft.com/a">learn.microsoft.com</a> <a href="#fnref2" class="footnote-backref">↩︎</a></p></li>' +
      '<li id="fn3"><p><em>example.com</em>. <a href="https://www.example.com/docs/page/">example.com</a> <a href="#fnref3" class="footnote-backref">↩︎</a></p></li>' +
      "</ol></section>";
    assert.deepEqual(
      splitReferences(html).references.map((ref) => ref.title),
      ["Microsoft Ignite 2026 Book of News", "Secure an MCP server - Microsoft Entra Agent ID", "example.com/docs/page"],
    );
  });

  test("only http and https sources become links", () => {
    const html =
      '<p>x</p><section class="footnotes"><ol><li id="fn1"><p><em>Local</em>. <a href="javascript:alert(1)">x</a> <a href="#fnref1" class="footnote-backref">↩︎</a></p></li></ol></section>';
    const [ref] = splitReferences(html).references;
    assert.equal(ref.title, "Local");
    assert.equal(ref.url, undefined);
    assert.equal(ref.learn, false);
  });
});

describe("prepareArticleHtml", () => {
  test("turns a first column of row labels into row headers when the corner cell is empty", () => {
    const html =
      "<table>\n<thead>\n<tr>\n<th></th>\n<th>Single</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>Credentials</td>\n<td>Held</td>\n</tr>\n</tbody>\n</table>";
    const { body } = prepareArticleHtml(html);
    assert.match(body, /<th scope="row">Credentials<\/th>/u);
    assert.match(body, /<td>Held<\/td>/u);
    // The empty corner is a data cell: an empty header cell would name nothing.
    assert.match(body, /<thead>\n<tr>\n<td><\/td>\n<th>Single<\/th>/u);
    assert.doesNotMatch(body, /<th><\/th>/u);
  });

  test("images that are not the post's own media are dropped, with a paragraph they leave empty", () => {
    const html =
      '<p><img src="https://uhf.microsoft.com/images/microsoft/RE1Mu3b.png" alt="The post title"></p>\n<p>First paragraph <img src="https://example.com/x.png" alt="x"> continues.</p>\n<p><img src="/blog-media/a/b.webp" alt="kept"></p>';
    const { body } = prepareArticleHtml(html);
    assert.doesNotMatch(body, /uhf\.microsoft\.com|example\.com/u);
    assert.doesNotMatch(body, /^<p>\s*<\/p>/u);
    assert.match(body, /<p>First paragraph  continues\.<\/p>/u);
    assert.match(body, /<img src="\/blog-media\/a\/b.webp" alt="kept" loading="lazy" decoding="async">/u);
  });

  test("leaves tables with a labelled corner cell alone", () => {
    const html = "<table><thead><tr><th>Name</th><th>Value</th></tr></thead><tbody><tr><td>a</td><td>1</td></tr></tbody></table>";
    assert.equal(prepareArticleHtml(html).body, html);
  });

  test("body images load lazily; the references come out as with splitReferences", () => {
    const { body, references } = prepareArticleHtml(`<p><img src="/blog-media/a/b.webp" alt="x"></p>${FOOTNOTES}`);
    assert.match(body, /<img src="\/blog-media\/a\/b.webp" alt="x" loading="lazy" decoding="async">/u);
    assert.equal(references.length, 2);
  });

  test("an image alone in a paragraph with a title becomes a figure with that caption", () => {
    const { body } = prepareArticleHtml(
      '<p>Before.</p>\n<p><img src="/blog-media/a/b.webp" alt="A gate on a lane" title="The approval gate &amp; its &lt;owner&gt;" width="1024" height="1024"></p>',
    );
    assert.equal(
      body,
      '<p>Before.</p>\n<figure><img src="/blog-media/a/b.webp" alt="A gate on a lane" width="1024" height="1024" loading="lazy" decoding="async"><figcaption>The approval gate &amp; its &lt;owner></figcaption></figure>',
    );
  });

  test("a diagram's figure gains the caption; untitled, inline and already captioned images are left alone", () => {
    const diagram = prepareArticleHtml(
      '<figure class="mermaid" data-diagram="aa"><img src="/blog-media/a/d.svg" alt="Diagram" title="How the token flows"></figure>',
    ).body;
    assert.match(diagram, /<figure class="mermaid" data-diagram="aa"><img src="\/blog-media\/a\/d.svg" alt="Diagram" loading="lazy" decoding="async"><figcaption>How the token flows<\/figcaption><\/figure>/u);
    const plain = prepareArticleHtml('<p><img src="/blog-media/a/b.webp" alt="x"></p>').body;
    assert.doesNotMatch(plain, /figure|figcaption/u);
    const inline = prepareArticleHtml('<p>See <img src="/blog-media/a/i.png" alt="icon" title="An icon"> here.</p>').body;
    assert.match(inline, /title="An icon"/u);
    assert.doesNotMatch(inline, /figcaption/u);
  });

  test("passes plain HTML through untouched", () => {
    assert.deepEqual(prepareArticleHtml("<p>Plain.</p>"), { body: "<p>Plain.</p>", references: [] });
  });

  test("an image whose src is a master with width variants gets their srcset and the column's sizes", () => {
    const imageVariants = new Map([
      [
        "/blog-media/a/gate.webp",
        [
          { url: "/blog-media/a/gate-640w.webp", width: 640 },
          { url: "/blog-media/a/gate-1024w.webp", width: 1024 },
          { url: "/blog-media/a/gate.webp", width: 1536 },
        ],
      ],
    ]);
    const { body } = prepareArticleHtml(
      '<p><img src="/blog-media/a/gate.webp" alt="A gate" title="The gate" width="1536" height="1024"></p>\n<p><img src="/blog-media/a/gate-640w.webp" alt="A variant used as it is"></p>',
      { imageVariants },
    );
    assert.equal(
      body,
      '<figure><img src="/blog-media/a/gate.webp" alt="A gate" width="1536" height="1024" srcset="/blog-media/a/gate-640w.webp 640w, /blog-media/a/gate-1024w.webp 1024w, /blog-media/a/gate.webp 1536w" sizes="' +
        ARTICLE_IMAGE_SIZES +
        '" loading="lazy" decoding="async"><figcaption>The gate</figcaption></figure>\n<p><img src="/blog-media/a/gate-640w.webp" alt="A variant used as it is" loading="lazy" decoding="async"></p>',
    );
    assert.equal(ARTICLE_IMAGE_SIZES, "(min-width: 768px) 42rem, calc(100vw - 2.5rem)");
    // Without variants (most posts), nothing changes but the lazy loading.
    assert.doesNotMatch(prepareArticleHtml('<p><img src="/blog-media/a/gate.webp" alt="A gate"></p>').body, /srcset|sizes/u);
  });

  test("a diagram wider than the column scrolls sideways in a named region, never below 70%, with a link to the SVG", () => {
    const { body } = prepareArticleHtml(
      `<figure class="mermaid" data-diagram="aa"><img src="/blog-media/a/narrow.svg" alt="A narrow flow" width="${DIAGRAM_ROOM_PX}" height="300"></figure>\n` +
        '<figure class="mermaid" data-diagram="bb"><img src="/blog-media/a/wide.svg" alt="A wide flow" title="How the token flows" width="3615" height="420"></figure>\n' +
        '<aside class="callout"><p><img src="/blog-media/a/plain.svg" alt="Not a diagram figure" width="3615" height="420"></p></aside>',
    );
    assert.equal(
      body,
      '<figure class="mermaid" data-diagram="aa"><img src="/blog-media/a/narrow.svg" alt="A narrow flow" width="638" height="300" loading="lazy" decoding="async"></figure>\n' +
        '<figure class="mermaid" data-diagram="bb"><div class="diagram-scroll" tabindex="0" role="region" aria-label="Diagram 2">' +
        '<img src="/blog-media/a/wide.svg" alt="A wide flow" width="3615" height="420" loading="lazy" decoding="async" style="--diagram-min-width:2531px"></div>' +
        '<a class="diagram-full" href="/blog-media/a/wide.svg">View full size<span class="sr-only"> of diagram 2</span></a>' +
        "<figcaption>How the token flows</figcaption></figure>\n" +
        '<aside class="callout"><p><img src="/blog-media/a/plain.svg" alt="Not a diagram figure" width="3615" height="420" loading="lazy" decoding="async"></p></aside>',
    );
    // A diagram without a width is left as it is.
    assert.doesNotMatch(prepareArticleHtml('<figure class="mermaid"><img src="/blog-media/a/d.svg" alt="x"></figure>').body, /diagram-scroll/u);
  });

  test("a diagram that would overflow a wide screen's figure by a few pixels at 70% fits it there instead", () => {
    assert.equal(DIAGRAM_ROOM_PX, 638);
    // 70% where that fits the figure, or where it overflows by more than 15%.
    assert.equal(diagramMinWidth(800), 560);
    assert.equal(diagramMinWidth(1100), 770);
    // In between, the figure's width: 960 px at 70% would hide 34 px behind a scroll.
    assert.equal(diagramMinWidth(960), DIAGRAM_ROOM_PX);
    assert.equal(diagramMinWidth(1040), DIAGRAM_ROOM_PX);
    assert.match(
      prepareArticleHtml('<figure class="mermaid"><img src="/blog-media/a/d.svg" alt="x" width="960" height="420"></figure>').body,
      /aria-label="Diagram 1"><img [^>]*style="--diagram-min-width:638px">/u,
    );
  });

  test("the fixture post's diagram scrolls and its illustration has a srcset", () => {
    const doc = documents.find((item) => item.id === "evidence-before-an-agent-goes-live")!;
    const { post } = processDocument(doc, new Date("2026-11-28T00:00:00Z"));
    assert.ok(post);
    const { body } = prepareArticleHtml(post.htmlContent, { imageVariants: post.imageVariants });
    assert.match(body, /<div class="diagram-scroll" tabindex="0" role="region" aria-label="Diagram 1"><img src="\/blog-media\/evidence-before-an-agent-goes-live\/diagram-[0-9a-f]{16}\.svg"[^>]* style="--diagram-min-width:2531px"><\/div><a class="diagram-full" href="\/blog-media\/evidence-before-an-agent-goes-live\/diagram-[0-9a-f]{16}\.svg">View full size/u);
    // Blog Writer's body image: a 1024 px master with 480 and 768 px variants.
    assert.match(body, /<figure><img src="\/blog-media\/evidence-before-an-agent-goes-live\/img-[0-9a-f]{16}\.webp"[^>]* srcset="[^"]*img-[0-9a-f]{16}-w480\.webp 480w, [^"]*img-[0-9a-f]{16}-w768\.webp 768w, [^"]*img-[0-9a-f]{16}\.webp 1024w" sizes="[^"]+"[^>]*><figcaption>/u);
  });

  test("no rendered post describes an image only as \"Diagram\" (Blog Writer's placeholder)", () => {
    const now = new Date("2026-11-28T00:00:00Z");
    for (const doc of documents) {
      const { post } = processDocument(doc, now);
      if (!post) continue;
      const html = prepareArticleHtml(post.htmlContent).body;
      assert.doesNotMatch(html, GENERIC_DIAGRAM_ALT, doc.id);
    }
    // ...and a post that does gets a notice in the log.
    const fixture = documents.find((doc) => doc.id === "least-privilege-tool-calls-for-ai-agents")!;
    const withPlaceholder = structuredClone(fixture) as Record<string, unknown>;
    withPlaceholder.htmlContent = String(withPlaceholder.htmlContent).replace(/alt="[^"]*"/u, 'alt="Diagram"');
    const result = processDocument(withPlaceholder, now);
    assert.ok(result.notices.some((notice) => notice.includes('placeholder alt text "Diagram"')), result.notices.join("\n"));
  });
});

describe("referencesSection", () => {
  const toc = (...ids: string[]): TocEntry[] => ids.map((id) => ({ id, text: id, level: 2 }));

  test("the footnotes are References, last in the table of contents", () => {
    const section = referencesSection(toc("threat-model", "a-checklist"), 6);
    assert.equal(section.id, "references");
    assert.equal(section.title, "References");
    assert.deepEqual(
      section.toc.map((entry) => entry.id),
      ["threat-model", "a-checklist", "references"],
    );
    assert.deepEqual(section.toc.at(-1), { id: "references", text: "References", level: 2 });
  });

  test("with a References heading of its own, the footnotes are Sources cited and the contents list References once", () => {
    const own = [...toc("threat-model"), { id: "references", text: "References", level: 2 as const }];
    const section = referencesSection(own, 13);
    assert.equal(section.id, "sources");
    assert.equal(section.title, "Sources cited");
    assert.deepEqual(section.toc, own);
  });

  test("a Sources heading as well: the footnotes take the next free id", () => {
    assert.equal(referencesSection(toc("references", "sources"), 2).id, "sources-2");
    assert.equal(referencesSection(toc("references", "sources", "sources-2"), 2).id, "sources-3");
    // Without a References heading, a Sources heading changes nothing.
    assert.equal(referencesSection(toc("sources"), 2).id, "references");
  });

  test("without footnotes the contents are the article's own", () => {
    const own = toc("threat-model");
    assert.deepEqual(referencesSection(own, 0).toc, own);
  });

  test("a post that ends with its own References list: one References section, no id twice", () => {
    const now = new Date("2026-11-28T00:00:00Z");
    const original = documents.find((item) => item.id === "least-privilege-tool-calls-for-ai-agents")!;
    const doc = structuredClone(original) as Record<string, unknown>;
    const reading =
      '<h2 id="references">References</h2>\n<ul>\n<li><a href="https://learn.microsoft.com/en-us/entra/workload-id/">Workload identities</a></li>\n</ul>\n';
    doc.htmlContent = String(doc.htmlContent).replace('<hr class="footnotes-sep">', `${reading}<hr class="footnotes-sep">`);
    doc.toc = [...(doc.toc as TocEntry[]), { id: "references", text: "References", level: 2 }];
    const { post, errors } = processDocument(doc, now);
    assert.ok(post, errors.join("\n"));

    const { body, references } = prepareArticleHtml(post.htmlContent);
    const section = referencesSection(post.toc, references.length);
    assert.equal(references.length, 6);
    assert.deepEqual([section.id, section.title], ["sources", "Sources cited"]);
    // The page's ids: the body's, the footnote section's and the table of contents' targets.
    const ids = [...body.matchAll(/\sid="([^"]+)"/gu)].map((match) => match[1]);
    assert.equal(ids.filter((id) => id === "references").length, 1);
    assert.ok(!ids.includes(section.id));
    const tocIds = section.toc.map((entry) => entry.id);
    assert.equal(new Set(tocIds).size, tocIds.length);
    assert.equal(tocIds.filter((id) => id === "references").length, 1);
  });
});
