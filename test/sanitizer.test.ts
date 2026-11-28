/**
 * The XSS corpus of the Blog Writer contracts against the rehype-sanitize schema generated from the
 * shared sanitizer profile (src/lib/sanitize.ts).
 *
 * test/fixtures/xss is a byte-exact copy of contracts/fixtures/xss in the Blog Writer repository
 * (Blog-Writer) at commit aae7232626fa7ff6a914ad954f902985cf3ae435: html/ holds hostile fragments
 * for the sanitizer, markdown/ hostile articles for the renderer. Here the Markdown sources are fed
 * to the sanitizer as raw HTML, which is what a renderer that passes raw HTML through (Blog Writer
 * v1) produced for the legacy documents.
 *
 * Every output must pass an audit that does not reuse the sanitizer's code: parse5 parses it the way
 * a browser parses the article container (a <div> in <body>), and every element, attribute and value
 * is checked against the profile JSON directly.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { defaultTreeAdapter, html as parse5Html, parseFragment } from "parse5";
import type { DefaultTreeAdapterMap } from "parse5";
import rehypeParse from "rehype-parse";
import rehypeStringify from "rehype-stringify";
import { unified } from "unified";
import profile from "../src/lib/sanitizer-profile.json" with { type: "json" };
import { renderArticleHtml, sanitizeArticleHtml, SANITIZE_SCHEMA } from "../src/lib/sanitize.ts";

type ParentNode = DefaultTreeAdapterMap["parentNode"];
type ChildNode = DefaultTreeAdapterMap["childNode"];

const here = path.dirname(fileURLToPath(import.meta.url));
const XSS_DIR = path.join(here, "fixtures", "xss");
const HTML_CASES = fs.readdirSync(path.join(XSS_DIR, "html")).filter((f) => f.endsWith(".html")).sort();
const MARKDOWN_CASES = fs.readdirSync(path.join(XSS_DIR, "markdown")).filter((f) => f.endsWith(".md")).sort();

const HTML_NS = parse5Html.NS.HTML;
const DANGEROUS = ["<script", "<iframe", "<object", "<embed", "<svg", "<math", "<form", "<base", "<meta", "<link", "<style", "<template"];

const tags: string[] = profile.tags;
const attributes: Record<string, string[]> = profile.attributes;
const classPatterns: Record<string, string> = profile.classPatterns;
const idPatterns: Record<string, string> = profile.idPatterns;
const urlPatterns: Record<string, string[]> = profile.urlPatterns;
const valuePatterns: Record<string, string> = profile.valuePatterns;
const re = (source: string) => new RegExp(source, "u");

function auditValue(tag: string, name: string, value: string): string | null {
  switch (name) {
    case "class": {
      const pattern = classPatterns[tag];
      const tokens = value.split(/\s+/u).filter(Boolean);
      return pattern && tokens.length > 0 && tokens.every((token) => re(pattern).test(token)) ? null : `class ${tag}=${value}`;
    }
    case "id":
      return idPatterns[tag] && re(idPatterns[tag]).test(value) ? null : `id ${tag}=${value}`;
    case "href":
    case "src":
      return urlPatterns[name].some((pattern) => re(pattern).test(value)) ? null : `${name} ${tag}=${value}`;
    case "style":
      return profile.styleValues.includes(value) ? null : `style ${tag}=${value}`;
    case "checked":
    case "disabled":
    case "title":
    case "alt":
      return null;
    default:
      return valuePatterns[name] && re(valuePatterns[name]).test(value) ? null : `${name} ${tag}=${value}`;
  }
}

/** Findings: everything in `html` that is outside the profile. Empty means clean. */
function audit(html: string): string[] {
  const findings: string[] = [];
  const container = defaultTreeAdapter.createElement("div", HTML_NS, []);
  const walk = (node: ParentNode): void => {
    for (const child of node.childNodes as ChildNode[]) {
      if (child.nodeName === "#comment") findings.push("comment");
      if (!("tagName" in child)) continue;
      const tag = child.tagName;
      if (child.namespaceURI !== HTML_NS) findings.push(`foreign element ${tag}`);
      if (!tags.includes(tag)) findings.push(`tag ${tag}`);
      for (const { name, value } of child.attrs) {
        if (tag === "a" && name === "rel") {
          if (value !== profile.linkRel) findings.push(`rel ${value}`);
          continue;
        }
        if (/^on/iu.test(name)) findings.push(`event handler ${tag}[${name}]`);
        if (!(attributes[tag] ?? []).includes(name)) {
          findings.push(`attribute ${tag}[${name}]`);
          continue;
        }
        const problem = auditValue(tag, name, value);
        if (problem) findings.push(problem);
      }
      if (tag === "a" && !child.attrs.some((attr) => attr.name === "rel")) findings.push("a without rel");
      if (tag === "input") {
        const attrs = Object.fromEntries(child.attrs.map((attr) => [attr.name, attr.value]));
        if (attrs.type !== "checkbox" || !("disabled" in attrs)) findings.push("input that is not a disabled checkbox");
      }
      walk(child);
    }
  };
  walk(parseFragment(container, html, {}));
  return findings;
}

function read(...parts: string[]): string {
  return fs.readFileSync(path.join(XSS_DIR, ...parts), "utf8");
}

describe("sanitizer profile -> rehype-sanitize schema", () => {
  test("allows exactly the profile's tags, drops the profile's raw-text elements, no id prefix", () => {
    assert.deepEqual([...(SANITIZE_SCHEMA.tagNames ?? [])].sort(), [...tags].sort());
    assert.deepEqual([...(SANITIZE_SCHEMA.strip ?? [])].sort(), [...profile.dropWithContent].sort());
    assert.equal(SANITIZE_SCHEMA.clobberPrefix, "");
    assert.equal(SANITIZE_SCHEMA.allowComments, false);
    assert.equal(SANITIZE_SCHEMA.allowDoctypes, false);
    assert.deepEqual(Object.keys(SANITIZE_SCHEMA.attributes ?? {}).sort(), Object.keys(attributes).sort());
  });

  test("the corpus is present", () => {
    assert.ok(HTML_CASES.length >= 20, `${HTML_CASES.length} html cases`);
    assert.ok(MARKDOWN_CASES.length >= 20, `${MARKDOWN_CASES.length} markdown cases`);
  });
});

describe("XSS corpus: hostile HTML fragments", () => {
  for (const name of HTML_CASES) {
    test(name, () => {
      const input = read("html", name);
      for (const legacy of [false, true]) {
        const output = renderArticleHtml(input, { legacy }).html;
        assert.deepEqual(audit(output), [], `${legacy ? "legacy" : "v2"} output: ${output}`);
        const lowered = output.toLowerCase();
        for (const marker of DANGEROUS) assert.ok(!lowered.includes(marker), `${marker} in ${output}`);
        for (const handler of ["onerror", "onclick", "onfocus"]) assert.ok(!lowered.includes(handler), `${handler} in ${output}`);
        assert.equal(renderArticleHtml(output, { legacy }).html, output, "sanitizing is idempotent");
      }
    });
  }
});

describe("XSS corpus: hostile Markdown sources passed through as raw HTML", () => {
  for (const name of MARKDOWN_CASES) {
    test(name, () => {
      const input = read("markdown", name);
      for (const legacy of [false, true]) {
        const output = renderArticleHtml(input, { legacy }).html;
        assert.deepEqual(audit(output), [], `${legacy ? "legacy" : "v2"} output: ${output}`);
        const lowered = output.toLowerCase();
        for (const marker of DANGEROUS) assert.ok(!lowered.includes(marker), `${marker} in ${output}`);
        assert.equal(renderArticleHtml(output, { legacy }).html, output, "sanitizing is idempotent");
      }
    });
  }
});

describe("profile rules", () => {
  test("allowed markup survives", () => {
    const output = sanitizeArticleHtml(read("html", "20-allowed-markup-survives.html"));
    for (const expected of [
      '<h2 id="intro">',
      'href="#fn1"',
      'id="fnref1"',
      'href="/blog/x"',
      'href="mailto:a@b.example"',
      'class="contains-task-list"',
      'class="task-list-item-checkbox"',
      'rel="noopener noreferrer"',
    ]) {
      assert.ok(output.includes(expected), `${expected} missing from ${output}`);
    }
  });

  test("unsafe URLs lose the attribute, safe ones survive", () => {
    for (const [html, absent] of [
      ['<a href="javascript:alert(1)">x</a>', "href="],
      ['<a href="//evil.example">x</a>', "href="],
      ['<a href="http://insecure.example">x</a>', "href="],
      ['<a href="https://ok.example/&#x0a;x">x</a>', "href="],
      ['<p><img alt="x" src="data:image/png;base64,iVBORw0KGgo="></p>', "<img"],
      ['<p><img alt="x" src="//evil.example/x.png"></p>', "<img"],
    ] as const) {
      assert.ok(!sanitizeArticleHtml(html).includes(absent), `${absent} kept for ${html}`);
    }
    const kept = sanitizeArticleHtml(
      '<p><a href="https://ok.example/p?q=1">a</a> <a href="/blog/x">b</a> <img alt="e" src="/blog-media/x/e.png"></p>'
    );
    for (const value of ['href="https://ok.example/p?q=1"', 'href="/blog/x"', 'src="/blog-media/x/e.png"']) {
      assert.ok(kept.includes(value), `${value} missing from ${kept}`);
    }
  });

  test("style values are compacted like the server does, other styles dropped", () => {
    const output = sanitizeArticleHtml(
      '<table><tr><td style="text-align: center;">a</td><td style="color:red">b</td><th style="TEXT-ALIGN:RIGHT">c</th></tr></table>'
    );
    assert.ok(output.includes('<td style="text-align:center">a</td>'), output);
    assert.ok(output.includes("<td>b</td>"), output);
    assert.ok(output.includes('<th style="text-align:right">c</th>'), output);
  });

  test("valid server output passes through unchanged", () => {
    const documents = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "blog", "documents.json"), "utf8")) as Array<{
      schemaVersion?: number;
      status?: string;
      htmlContent?: string;
    }>;
    const identity = unified()
      .use(rehypeParse, { fragment: true })
      .use(rehypeStringify, { characterReferences: { useNamedReferences: true } });
    const published = documents.filter((doc) => doc.schemaVersion === 2 && doc.status === "published" && doc.htmlContent);
    assert.ok(published.length >= 2);
    for (const doc of published) {
      const html = doc.htmlContent as string;
      assert.equal(sanitizeArticleHtml(html), String(identity.processSync(html)));
      assert.deepEqual(audit(sanitizeArticleHtml(html)), []);
    }
  });
});
