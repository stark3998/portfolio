/**
 * Smoke test of the built standalone server (`npm run build`, then `npm run test:smoke`): starts
 * start.mjs on a free port with BLOG_SOURCE=fixtures and checks what Blog Writer and visitors rely
 * on: the pages (hubs, work, about), real 404s and the 410 of a post taken down (with its ways on),
 * the bw-updated-at marker, the article's references, its checklist, citation markers and named
 * tables, its images' srcsets, wide diagrams and hero crops, /blog-media with its headers, the
 * IndexNow key file and the internal /_bw routes. No Azure access.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POST = "least-privilege-tool-calls-for-ai-agents";
/** The fixture post with width variants, hero crops and a 3,615 px diagram. */
const IMAGES_POST = "evidence-before-an-agent-goes-live";
const STORED_UPDATED_AT = "2026-11-24T09:30:00Z";
const INDEXNOW_KEY = "smoke-test-indexnow-key-0123456789";

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

let server;
let base;
let output = "";

before(async () => {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ["start.mjs"], {
    cwd: root,
    env: {
      ...process.env,
      BLOG_SOURCE: "fixtures",
      BLOG_FIXTURES_DIR: path.join(root, "test", "fixtures", "blog"),
      PORTFOLIO_BIND: "127.0.0.1",
      PORT: String(port),
      PORTFOLIO_WARMUP: "0",
      INDEXNOW_KEY,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (chunk) => (output += chunk));
  server.stderr.on("data", (chunk) => (output += chunk));
  const deadline = Date.now() + 30_000;
  for (;;) {
    try {
      if ((await fetch(`${base}/_bw/health`)).ok) return;
    } catch {
      // not listening yet
    }
    if (server.exitCode !== null || Date.now() > deadline) {
      throw new Error(`the standalone server did not start:\n${output}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
});

after(() => {
  server?.kill("SIGTERM");
});

async function get(pathname, init) {
  const response = await fetch(`${base}${pathname}`, { redirect: "manual", ...init });
  return { response, text: await response.text() };
}

/** The meta tags the way Blog Writer's publish job reads them (domain.articles.has_published_marker). */
function publishedMarker(html) {
  for (const [, attributes] of html.matchAll(/<meta\b([^>]*)>/giu)) {
    const values = Object.fromEntries(
      [...attributes.matchAll(/([A-Za-z_:][-A-Za-z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gu)].map(([, name, double, single]) => [
        name.toLowerCase(),
        double ?? single,
      ])
    );
    if (values.name === "bw-updated-at") return values.content;
  }
  return undefined;
}

describe("standalone server (fixtures)", () => {
  test("/_bw/health answers ok", async () => {
    const { response, text } = await get("/_bw/health");
    assert.equal(response.status, 200);
    assert.equal(text, "ok");
  });

  test("pages render, and their static assets are served", async () => {
    for (const pathname of [
      "/",
      "/work",
      "/about",
      "/blog",
      "/topics/agents",
      "/topics/identity",
      "/topics/governance",
      "/ignite-2026",
      "/ai",
      "/contact",
      "/editorial",
      "/ai/entra-migration-dashboard",
    ]) {
      const { response, text } = await get(pathname);
      assert.equal(response.status, 200, pathname);
      assert.equal((text.match(/<h1[\s>]/gu) ?? []).length, 1, `${pathname}: one h1`);
    }
    const { text } = await get("/blog");
    assert.ok(text.includes(`/blog/${POST}`));
    const stylesheet = text.match(/\/_next\/static\/[^"]+\.css/u)?.[0];
    assert.ok(stylesheet, "no stylesheet on /blog");
    assert.equal((await get(stylesheet)).response.status, 200);
  });

  // Bing Webmaster Tools reports an empty alt as "Alt attribute for images is missing": every image
  // carries a description, and the ones a screen reader should skip say so with aria-hidden instead.
  test("every image on every page has non-empty alt text", async () => {
    for (const pathname of ["/", "/work", "/about", "/blog", "/topics/agents", "/ignite-2026", "/contact", "/editorial", `/blog/${POST}`]) {
      const { text } = await get(pathname);
      const images = text.match(/<img\b[^>]*>/gu) ?? [];
      for (const tag of images) {
        const alt = tag.match(/\balt="([^"]*)"/u)?.[1];
        assert.ok(alt && alt.trim(), `${pathname}: ${tag.slice(0, 160)}`);
      }
    }
  });

  test("the résumé is served as a PDF and linked from the header, the menu, /about and /contact", async () => {
    const pdf = await fetch(`${base}/resume.pdf`);
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString("latin1"), "%PDF-");
    // The header and the menu on every page, and once more on /about and /contact.
    for (const [pathname, links] of [["/", 2], ["/work", 2], ["/about", 3], ["/contact", 3]]) {
      const { text } = await get(pathname);
      assert.equal((text.match(/<a [^>]*href="\/resume\.pdf"[^>]*target="_blank"/gu) ?? []).length, links, pathname);
    }
  });

  test("an article carries the bw-updated-at marker of its stored document", async () => {
    const { response, text } = await get(`/blog/${POST}?bw-verify=20261127T000000Z`, { headers: { "user-agent": "BlogWriter/2.0" } });
    assert.equal(response.status, 200);
    assert.equal(publishedMarker(text), STORED_UPDATED_AT);
  });

  test("the home page leads with the name as its only h1, a picture of the projects, the day job, then the projects", async () => {
    const { text } = await get("/");
    const plain = text.replaceAll("<!-- -->", "");
    assert.match(text, /<h1[^>]*>Jatin Madan<\/h1>/u);
    assert.match(plain, /Engineering Manager 2 · Deloitte · Seattle, Washington/u);
    assert.match(text, /href="\/blog\/rss.xml"/u);
    // One filled button in the first screen, and a way to the person; the follow links are icons beside them.
    const hero = text.match(/<section aria-labelledby="hero-title"[\s\S]*?<\/section>/u)?.[0] ?? "";
    assert.equal((hero.match(/btn-primary/gu) ?? []).length, 1);
    assert.match(hero, /<a class="btn btn-secondary" [^>]*href="\/about"[^>]*>About me<\/a>/u);
    assert.match(hero, /class="hero-collage"/u);
    assert.doesNotMatch(text, /Follow on LinkedIn/u);
    // Under the name, the certification badges chosen (each a link to Credly) and the credentials in
    // words: the CISSP as an exam passed, first.
    const credentials = [...(hero.match(/<ul class="cred-line[^"]*"[^>]*>([\s\S]*?)<\/ul>/u)?.[1] ?? "").matchAll(/<li>([^<]+)<\/li>/gu)].map((m) => m[1]);
    assert.deepEqual(credentials, ["CISSP exam passed", "11 Microsoft certifications earned"]);
    assert.ok(hero.indexOf('class="cred-line') > hero.indexOf("</h1>"), "the credentials sit under the name");
    const badges = [...hero.matchAll(/<a href="(https:\/\/www\.credly\.com\/badges\/[^"]+)"[^>]*><img src="(\/badges\/[^"]+)"/gu)].map((m) => m[2]);
    assert.deepEqual(badges, [
      "/badges/azure-solutions-architect-expert.webp",
      "/badges/devops-engineer-expert.webp",
      "/badges/claude-certified-architect-foundations.webp",
      "/badges/claude-certified-associate-foundations.webp",
    ]);
    for (const href of ["https://www.linkedin.com/in/jatin39/", "https://github.com/stark3998", "https://twitter.com/jatumadan", "/blog/rss.xml"]) {
      assert.match(hero, new RegExp(`<a href="${href.replaceAll("/", "\\/").replaceAll(".", "\\.")}"[^>]*class="icon-btn"`, "u"), href);
    }
    // What I work on, right under the hero: the current role's three parts, each with its topic hub,
    // the record before it (dated, newest first) and the way into /about.
    const sections = [...text.matchAll(/<section [^>]*id="([^"]+)"/gu)].map((match) => match[1]);
    assert.deepEqual(sections, ["focus", "work", "writing", "credentials", "contact"]);
    const focus = plain.match(/<section [^>]*id="focus"[\s\S]*?<\/section>/u)?.[0] ?? "";
    assert.match(focus, /<h2 id="focus-title"[^>]*>What I work on<\/h2>/u);
    assert.match(focus, /At Deloitte, I&#x27;m leading identity modernization/u);
    for (const href of ["/topics/identity", "/topics/agents", "/topics/governance", "/about#experience"]) {
      assert.ok(focus.includes(`href="${href}"`), href);
    }
    assert.match(focus, /Directed the Okta-to-Entra migration workstream for approximately 2,000 application instances/u);
    const senior = focus.indexOf("Cloud Security Senior Consultant, Deloitte");
    const masters = focus.indexOf("Master of Computer Science, UC Irvine");
    const india = focus.indexOf("Four roles at Deloitte in India");
    assert.ok(senior > 0 && senior < masters && masters < india, "Before this: newest first");
    for (const phrase of [/At Deloitte since/u, /since January 2020/u, /2020 – now/u, /six-agent/u, /machine-speed/u]) {
      assert.doesNotMatch(plain, phrase);
    }
    // The apps are "Projects" (still at /work), in the menu too.
    assert.match(text, /<h2 id="work-title"[^>]*>Projects<\/h2>/u);
    assert.match(text, /<a [^>]*href="\/work"[^>]*>Projects<\/a>/u);
    assert.doesNotMatch(text, /<a [^>]*href="\/work"[^>]*>Work<\/a>/u);
    for (const [id, width] of [
      ["roadtrip-copilot", 390],
      ["entra-permissions-analyzer", 390],
      ["external-id-lab", 640],
    ]) {
      assert.ok(text.includes(`/work/${id}-${width}.webp`), id);
      assert.ok(text.includes(`href="/work#${id}"`), id);
    }
    // The ways in: the best-sourced current article, and the Ignite 2026 hub.
    const entry = text.replaceAll("<!-- -->", "").match(/<dl class="entry-points[^"]*">([\s\S]*?)<\/dl>/u)?.[1] ?? "";
    assert.match(entry, /<dt>Start here<\/dt>\s*<dd><a class="entry-link" [^>]*href="\/blog\/least-privilege-tool-calls-for-ai-agents"/u);
    assert.match(entry, /Now tracking<\/dt>\s*<dd><a class="entry-link" [^>]*href="\/ignite-2026"/u);
    // The apps with a narrow sign-in page stand in a phone drawn in CSS: on their cards and in the hero's picture.
    assert.equal((text.match(/class="device"/gu) ?? []).length, 4);
    const shot = await get("/work/roadtrip-copilot-780.webp");
    assert.equal(shot.response.status, 200);
    assert.match(shot.response.headers.get("cache-control") ?? "", /max-age=604800/u);
    assert.equal((await get("/work/external-id-lab-960.webp")).response.status, 200);
    // The certification badges are self-hosted, and cached like the screenshots.
    const badge = await get("/badges/azure-fundamentals.webp");
    assert.equal(badge.response.status, 200);
    assert.match(badge.response.headers.get("cache-control") ?? "", /max-age=604800/u);
    assert.doesNotMatch(text, /images\.credly\.com/u);
  });

  test("the CISSP is stated as an exam passed, never as a credential held", async () => {
    // ISC2 grants the certification only after endorsement; until then only "exam passed" may be said.
    for (const pathname of ["/", "/about", "/contact", `/blog/${POST}`]) {
      const plain = (await get(pathname)).text.replaceAll("<!-- -->", "");
      const mentions = plain.split("CISSP").slice(1);
      assert.ok(mentions.length > 0, `${pathname} mentions the CISSP exam`);
      for (const after of mentions) assert.match(after, /^ exam/u, `${pathname}: "CISSP${after.slice(0, 20)}"`);
      assert.doesNotMatch(plain, /Jatin Madan,? CISSP|CISSP[- ]certified/iu, pathname);
    }
  });

  test("topic hubs list their posts; unknown topics are 404s", async () => {
    const agents = await get("/topics/agents");
    assert.ok(agents.text.includes(`/blog/${POST}`));
    assert.match(agents.text, /"@type":"CollectionPage"/u);
    // Community credit: plain, followed links.
    assert.match(agents.text, />From the community<\/h2>/u);
    assert.match(agents.text, /<a href="https:\/\/jannikreinhard\.com\/" class="[^"]*"[^>]*data-track-name="outbound_click"/u);
    assert.doesNotMatch(agents.text, /<a [^>]*href="https:\/\/jannikreinhard\.com\/"[^>]*rel=/u);
    // Cross-listed by its "identity" tag.
    assert.ok((await get("/topics/identity")).text.includes(`/blog/${POST}`));
    assert.equal((await get("/topics/platform")).response.status, 404);
  });

  test("/about credits the community, grouped", async () => {
    const { text } = await get("/about");
    assert.match(text, />Learn from the community<\/h2>/u);
    assert.match(text, />Identity and Microsoft Entra<\/h3>/u);
    assert.ok(text.includes('href="https://entra.news/"'));
    assert.ok(text.includes('href="https://www.cloud-architekt.net/"'));
    assert.doesNotMatch(text, /nofollow/u);
  });

  test("an article shows its references, update date, series and author", async () => {
    // React separates adjacent text nodes with <!-- --> in server HTML.
    const text = (await get(`/blog/${POST}`)).text.replaceAll("<!-- -->", "");
    assert.match(text, /<h2[^>]*id="references-title"[^>]*>References<\/h2>/u);
    assert.match(text, /<li id="fn4"/u);
    assert.match(text, /Microsoft Learn/u);
    assert.match(text, /learn\.microsoft\.com/u);
    assert.doesNotMatch(text, /<section class="footnotes"/u);
    assert.doesNotMatch(text, /nofollow[^>]*>[^<]*(?:Workload identity|Top 10 for LLM)/u);
    // Updated on the day of its correction: the content change the document records.
    assert.match(text, /Updated <time dateTime="2026-11-24T00:00:00Z"/u);
    assert.match(text, /Part 2 of 4 in Agent identity in practice/u);
    assert.match(text, /Follow on LinkedIn/u);
    assert.match(text, /href="\/about"/u);
    // Structured data: the dated correction, the author's page, the hub the post belongs to.
    assert.match(text, /"correction":\[\{"@type":"CorrectionComment","text":"Clarified that write operations get tokens shorter than five minutes\.","datePublished":"2026-11-24"\}\]/u);
    assert.match(text, /"author":\{"@type":"Person","@id":"[^"]+\/#person","name":"Jatin Madan","url":"[^"]+\/about"\}/u);
    assert.match(text, /"isPartOf":\[\{"@id":"[^"]+\/#website"\},\{"@id":"[^"]+\/topics\/agents#collection"\}\]/u);
    assert.match(text, /"primaryImageOfPage":\{"@type":"ImageObject","url":"[^"]+\/blog-media\/least-privilege-tool-calls-for-ai-agents\/hero-de938de3de85\.svg"/u);
    // Answer first: the post's summary in a box under the title, with its count of sources.
    assert.match(text, /<section aria-labelledby="summary-title" class="summary-box[^"]*"><h2 id="summary-title">In short<\/h2><p class="summary-text">How to give an agent exactly the access/u);
    assert.match(text, /<a href="#references" class="link text-ink">6 sources<\/a>/u);
    // How it was made, the editorial standards (also in the author box) and a way to report an error.
    assert.match(text, /<h2 id="provenance-title"[^>]*>How this article was made<\/h2>/u);
    assert.equal((text.match(/href="\/editorial"/gu) ?? []).length >= 3, true);
    assert.match(text, /href="mailto:[^"?]+\?subject=Correction%3A%20Least-privilege/u);
  });

  test("an article's checklist, citation markers and tables are named for assistive technology", async () => {
    const text = (await get(`/blog/${POST}`)).text;
    const body = text.match(/<div class="blog-content">([\s\S]*?)<\/div><section id="references"/u)?.[1] ?? "";
    assert.ok(body.length > 0, "no article body");
    // The checklist: no checkbox without a name, a box drawn in CSS; a ticked item says so.
    assert.doesNotMatch(body, /<input/u);
    assert.match(body, /<ul class="contains-task-list" role="list">/u);
    assert.equal((body.match(/<span class="task-box task-box-checked" aria-hidden="true"><\/span><span class="sr-only">Checked: <\/span>/gu) ?? []).length, 2);
    assert.equal((body.match(/<span class="task-box" aria-hidden="true"><\/span> /gu) ?? []).length, 4);
    // Every marker shows its source's number, as the References list numbers it, never [2:1].
    const markers = [...body.matchAll(/<sup class="footnote-ref"><a ([^>]*)>([^<]*)<\/a><\/sup>/gu)].map(([, attributes, label]) => ({
      href: /href="#fn(\d+)"/u.exec(attributes)?.[1],
      id: /id="([^"]+)"/u.exec(attributes)?.[1],
      name: /aria-label="Reference (\d+)"/u.exec(attributes)?.[1],
      label,
    }));
    assert.equal(markers.length, 8);
    for (const marker of markers) assert.ok(marker.href && marker.label === `[${marker.href}]` && marker.name === marker.href, JSON.stringify(marker));
    assert.ok(markers.some((marker) => marker.id === "fnref2:1" && marker.label === "[2]"));
    assert.doesNotMatch(body, /\[\d+:\d+\]/u);
    // ...and each of reference 2's back-links (a, b) returns to its own marker.
    const reference = text.match(/<li id="fn2"[\s\S]*?<\/li>/u)?.[0] ?? "";
    assert.deepEqual(
      [...reference.matchAll(/<a href="#(fnref[^"]+)"[^>]*>([a-z])</gu)].map(([, href, letter]) => `${letter} ${href}`),
      ["a fnref2", "b fnref2:1"]
    );
    // The table's region and its visually hidden caption are named after the heading above it.
    assert.match(body, /<div class="table-scroll" tabindex="0" role="region" aria-label="Table: Threat model"><table><caption class="sr-only">Table: Threat model<\/caption>/u);
    assert.doesNotMatch(body, /aria-label="Table \d+"/u);

    const dialect = (await get("/blog/code-blocks-callouts-and-tables")).text;
    assert.deepEqual(
      [...dialect.matchAll(/<div class="table-scroll" tabindex="0" role="region" aria-label="([^"]+)"><table><caption class="sr-only">([^<]+)</gu)].map(
        ([, region, caption]) => (region === caption ? region : `${region} / ${caption}`)
      ),
      ["Table: Callouts", "Table 1: Tables", "Table 2: Tables", "Table 3: Tables", "Table 4: Tables"]
    );
    assert.match(dialect, /<pre tabindex="0" role="region" aria-label="Code sample 1" class="highlight">/u);
  });

  test("the editorial standards say how articles are made, cited, corrected and credited", async () => {
    const { text } = await get("/editorial");
    for (const heading of ["How an article is made", "Sources are cited", "Corrections are dated", "Community work is credited"]) {
      assert.ok(text.includes(`>${heading}</h2>`), heading);
    }
    assert.match(text, /Blog Writer, an AI pipeline I built and run/u);
    assert.doesNotMatch(text, /Every claim in an article is cited/u);
    assert.match(text, /"@type":"WebPage"/u);
    assert.ok((await get("/")).text.includes('href="/editorial"'), "the footer links the editorial standards");
  });

  test("a post without sources does not claim the editorial standards, and its byline says it is an AI-drafted summary", async () => {
    const text = (await get("/blog/code-blocks-callouts-and-tables")).text.replaceAll("<!-- -->", "");
    assert.match(text, /<h2 id="provenance-title"[^>]*>About this post<\/h2>/u);
    assert.match(text, /earlier, more automated version of the publishing pipeline/u);
    assert.doesNotMatch(text, /How this article was made/u);
    assert.match(text, /AI-drafted summary, published by <a [^>]*href="\/about"/u);
    assert.match(text, />Published by<\/p>/u);
    assert.doesNotMatch(text, />Written by<\/p>/u);
  });

  test("an article offers its images' width variants, scrolls a wide diagram and lists the hero crops first", async () => {
    const { response, text } = await get(`/blog/${IMAGES_POST}`);
    assert.equal(response.status, 200);
    const media = `/blog-media/${IMAGES_POST}/`;
    // The hero: the full-size master as src, its variants narrowest first, the hero's sizes; fetched first.
    // Blog Writer's names and widths: hero-<sha>.webp, 1536 px, and hero-<sha>-w640 (960, 1200).
    const hero = text.match(new RegExp(`<img src="${media}hero-[0-9a-f]{16}\\.webp"[^>]*>`, "u"))?.[0] ?? "";
    const heroSrcSet = /srcSet="([^"]+)"/u.exec(hero)?.[1] ?? "";
    assert.match(
      heroSrcSet,
      /^\S+hero-[0-9a-f]{16}-w640\.webp 640w, \S+hero-[0-9a-f]{16}-w960\.webp 960w, \S+hero-[0-9a-f]{16}-w1200\.webp 1200w, \S+hero-[0-9a-f]{16}\.webp 1536w$/u
    );
    assert.match(hero, /sizes="\(min-width: 1200px\) 68rem, 100vw"/u);
    assert.match(hero, /loading="eager" fetchPriority="high" decoding="async"/u);
    assert.ok(text.includes(`<link rel="preload" as="image" fetchPriority="high" imageSrcSet="${heroSrcSet}" imageSizes="(min-width: 1200px) 68rem, 100vw"/>`));
    const variant = await fetch(`${base}${heroSrcSet.split(" ")[0]}`);
    assert.equal(variant.status, 200);
    assert.equal(variant.headers.get("content-type"), "image/webp");
    // A body image with variants (a 1024 px master, 480 and 768): its srcset and the column's sizes, loaded lazily.
    assert.match(
      text,
      new RegExp(
        `<figure><img src="${media}img-[0-9a-f]{16}\\.webp"[^>]* srcset="[^"]+ 480w, [^"]+ 768w, [^"]+ 1024w" sizes="\\(min-width: 768px\\) 42rem, calc\\(100vw - 2\\.5rem\\)" loading="lazy"[^>]*><figcaption>`,
        "u"
      )
    );
    // The 3,615 px diagram: a focusable region that scrolls, never below 70%, then a link to the SVG.
    const diagram = text.match(/<figure class="mermaid"[\s\S]*?<\/figure>/u)?.[0] ?? "";
    assert.match(diagram, /<div class="diagram-scroll" tabindex="0" role="region" aria-label="Diagram 1"><img [^>]*width="3615"[^>]*style="--diagram-min-width:2531px"><\/div>/u);
    const svg = /<a class="diagram-full" href="([^"]+)">View full size<span class="sr-only"> of diagram 1<\/span><\/a><figcaption>/u.exec(diagram)?.[1];
    assert.ok(svg?.startsWith(`${media}diagram-`), diagram);
    const opened = await fetch(`${base}${svg}`, { headers: { "accept-encoding": "gzip" } });
    assert.equal(opened.status, 200);
    assert.equal(opened.headers.get("content-type"), "image/svg+xml");
    // Opened on its own, the SVG may use the fonts embedded in it, and nothing else.
    assert.equal(opened.headers.get("content-security-policy"), "default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox");
    // Structured data: the hero's crops (16x9, 4x3, 1x1, at Blog Writer's sizes), then the whole
    // illustration. Not the social card, which is text: it stays the og:image and twitter:image.
    const imageList = text.match(/"image":\[([^\]]*)\]/u)?.[1] ?? "";
    const images = [...imageList.matchAll(/"url":"[^"]+\/(hero-[^"]+)","width":(\d+),"height":(\d+)/gu)].map(
      ([, file, width, height]) => `${file.replace(/^hero-[0-9a-f]{16}(-[^.]+)?\.webp$/u, "hero$1")} ${width}x${height}`
    );
    assert.deepEqual(images, ["hero-16x9 1536x864", "hero-4x3 1365x1024", "hero-1x1 1024x1024", "hero 1536x1024"]);
    assert.doesNotMatch(imageList, /\/og-/u);
    assert.match(text, new RegExp(`<meta property="og:image" content="https://[^"]+${media}og-[0-9a-f]{16}\\.png"/>`, "u"));
    assert.match(text, new RegExp(`<meta name="twitter:image" content="https://[^"]+${media}og-[0-9a-f]{16}\\.png"/>`, "u"));
  });

  test("a hub's lead card offers its hero's width variants; images skip next/image", async () => {
    const { text } = await get("/topics/governance");
    const card = text.match(new RegExp(`<img src="/blog-media/${IMAGES_POST}/hero-[0-9a-f]{16}\\.webp"[^>]*>`, "u"))?.[0] ?? "";
    assert.match(card, /srcSet="\S+ 640w, \S+ 960w, \S+ 1200w, \S+ 1536w"/u);
    assert.match(card, /sizes="\(min-width: 1024px\) 40rem, calc\(100vw - 2\.5rem\)"/u);
    assert.match(card, /loading="eager" fetchPriority="high"/u);
    // An SVG hero has no variants: its src alone (the lead on /blog).
    const blog = (await get("/blog")).text;
    assert.match(blog, /<img src="\/blog-media\/code-blocks-callouts-and-tables\/hero-80489d0a4773\.svg" width="1200" height="630"/u);
    for (const page of [text, blog]) assert.doesNotMatch(page, /data-nimg|\/_next\/image/u);
  });

  test("the pages taken down for good answer 410 Gone, and nothing links them", async () => {
    for (const pathname of [
      "/frontier-threat-defense",
      "/ai/frontier-threat-defense-kill-chain",
      "/ai/frontier-threat-defense-program-strategy",
      "/artifacts/frontier-threat-defense-kill-chain.html",
      "/artifacts/frontier-threat-defense-program-strategy.html",
    ]) {
      const { response } = await get(pathname);
      assert.equal(response.status, 410, pathname);
      assert.match(response.headers.get("x-robots-tag") ?? "", /^noindex\b/u, pathname);
    }
    for (const pathname of ["/", "/ai", "/blog", "/sitemap.xml", "/blog/rss.xml"]) {
      assert.doesNotMatch((await get(pathname)).text, /frontier-threat-defense/u, pathname);
    }
  });

  test("unknown and future posts are real 404s", async () => {
    for (const slug of ["not-a-post", "scheduled-for-next-year"]) {
      const { response, text } = await get(`/blog/${slug}`);
      assert.equal(response.status, 404, slug);
      assert.match(text, /This page does not exist/u, slug);
    }
  });

  test("a post taken down (its document a tombstone) answers 410 Gone, noindex, with a page that leads on", async () => {
    const { response, text } = await get("/blog/withdrawn-post");
    assert.equal(response.status, 410);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html/u);
    assert.match(response.headers.get("x-robots-tag") ?? "", /^noindex\b/u);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/u);
    assert.match(response.headers.get("content-security-policy") ?? "", /default-src 'self'/u);
    assert.match(text, /<meta name="robots" content="noindex">/u);
    assert.equal((text.match(/<h1[\s>]/gu) ?? []).length, 1);
    assert.match(text, /<h1>This article was retired<\/h1>/u);
    assert.match(text, /<a [^>]*href="\/blog"/u);
    // No dead end: the site's sections, the newest posts from the blog cache, the hubs and Ignite 2026.
    const links = (id) =>
      [...(text.match(new RegExp(`<section aria-labelledby="${id}">([\\s\\S]*?)</section>`, "u"))?.[1] ?? "").matchAll(/<a href="([^"]+)">/gu)].map(
        (match) => match[1]
      );
    assert.deepEqual(links("latest-title"), ["/blog/code-blocks-callouts-and-tables", `/blog/${POST}`, `/blog/${IMAGES_POST}`]);
    assert.deepEqual(links("topics-title"), ["/topics/agents", "/topics/identity", "/topics/governance", "/ignite-2026"]);
    for (const href of ["/work", "/about", "/contact"]) assert.ok(text.includes(`<li><a href="${href}">`), href);
    for (const href of [...links("latest-title"), ...links("topics-title")]) {
      assert.equal((await get(href)).response.status, 200, href);
    }
    const head = await get("/blog/withdrawn-post", { method: "HEAD" });
    assert.equal(head.response.status, 410);
    assert.equal(head.text, "");
    // Nothing lists it.
    for (const pathname of ["/blog", "/sitemap.xml", "/blog/rss.xml"]) {
      assert.doesNotMatch((await get(pathname)).text, /withdrawn-post/u, pathname);
    }
  });

  test("a renamed post's old slug is a permanent redirect to the new one", async () => {
    const { response } = await get("/blog/agent-least-privilege-field-guide");
    assert.equal(response.status, 308);
    assert.equal(new URL(response.headers.get("location"), base).pathname, `/blog/${POST}`);
  });

  test("pages carry the Content-Security-Policy, with the narrow exceptions", async () => {
    const home = (await get("/")).response.headers.get("content-security-policy") ?? "";
    assert.match(home, /default-src 'self'/u);
    assert.match(home, /img-src 'self'/u);
    assert.doesNotMatch(home, /unsafe-eval/u);
    const artifactResponse = (await get("/artifacts/entra-migration-dashboard.html")).response;
    const artifact = artifactResponse.headers.get("content-security-policy") ?? "";
    assert.match(artifact, /font-src [^;]*https:\/\/fonts\.gstatic\.com/u);
    // Indexed as part of the /ai page that frames it, not as a copy of its own.
    assert.equal(artifactResponse.headers.get("x-robots-tag"), "noindex, indexifembedded");
  });

  test("/blog-media serves listed assets with the security headers, and nothing else", async () => {
    const { response } = await get(`/blog-media/${POST}/hero-de938de3de85.svg`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/svg+xml");
    assert.equal(response.headers.get("cache-control"), "public, max-age=31536000, immutable");
    assert.equal(response.headers.get("content-security-policy"), "default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    const missing = await get(`/blog-media/${POST}/not-listed.png`);
    assert.equal(missing.response.status, 404);
    assert.equal(missing.response.headers.get("x-content-type-options"), "nosniff");
  });

  test("the sitemap and the feed list the posts", async () => {
    const sitemap = await get("/sitemap.xml");
    assert.equal(sitemap.response.status, 200);
    assert.ok(sitemap.text.includes(`/blog/${POST}</loc>`));
    for (const pathname of ["/work", "/about", "/topics/agents", "/topics/identity", "/topics/governance", "/ignite-2026"]) {
      assert.ok(sitemap.text.includes(`${pathname}</loc>`), pathname);
    }
    const feed = await get("/blog/rss.xml");
    assert.equal(feed.response.status, 200);
    assert.ok(feed.text.includes(`/blog/${POST}</link>`));
  });

  test("the sitemap dates only what it can vouch for; pages invite large image previews", async () => {
    const { text } = await get("/sitemap.xml");
    const entry = (pathname) => text.match(new RegExp(`<url>\\s*<loc>[^<]*${pathname}</loc>[\\s\\S]*?</url>`, "u"))?.[0] ?? "";
    assert.match(entry("/about"), /<lastmod>\d{4}-\d{2}-\d{2}/u);
    assert.doesNotMatch(entry("/contact"), /<lastmod>/u);
    assert.match(entry("/blog"), /<lastmod>2026-11-2\d/u);
    assert.match(entry("/editorial"), /<lastmod>2026-11-30/u);
    assert.match(entry(`/blog/${POST}`), /<lastmod>2026-11-24/u);
    assert.doesNotMatch(text, /<changefreq>|<priority>/u);
    const home = (await get("/")).text;
    assert.match(home, /<meta name="robots" content="index, follow, max-image-preview:large"/u);
  });

  test("the feeds carry whole articles, a channel image, and one feed per topic", async () => {
    const feed = (await get("/blog/rss.xml")).text;
    assert.match(feed, /<guid isPermaLink="true">https:\/\/[^<]+\/blog\/least-privilege-tool-calls-for-ai-agents<\/guid>/u);
    assert.match(feed, /<dc:creator>Jatin Madan<\/dc:creator>/u);
    assert.match(feed, /<image>\s*<url>https:\/\/[^<]+\/feed-icon\.png<\/url>/u);
    assert.match(feed, /<content:encoded><!\[CDATA\[<p><img src="https:\/\/[^"]+\/blog-media\/least-privilege-tool-calls-for-ai-agents\/hero-de938de3de85\.svg"/u);
    assert.equal((await get("/feed-icon.png")).response.status, 200);

    const agents = await get("/topics/agents/rss.xml");
    assert.equal(agents.response.status, 200);
    assert.match(agents.response.headers.get("content-type") ?? "", /^application\/rss\+xml/u);
    assert.ok(agents.text.includes(`/blog/${POST}</link>`));
    assert.match(agents.text, /<title>Jatin Madan: AI agents<\/title>/u);
    assert.equal((await get("/topics/platform/rss.xml")).response.status, 404);

    const hub = (await get("/topics/agents")).text;
    assert.match(hub, /<link rel="alternate" type="application\/rss\+xml"[^>]* href="[^"]*\/topics\/agents\/rss\.xml"/u);
    assert.match(hub, /<link rel="alternate" type="application\/rss\+xml"[^>]* href="\/blog\/rss\.xml"/u);

    for (const guess of ["/feed.xml", "/rss.xml"]) {
      const { response } = await get(guess);
      assert.equal(response.status, 308, guess);
      assert.equal(new URL(response.headers.get("location"), base).pathname, "/blog/rss.xml", guess);
    }
  });

  test("the IndexNow key file answers only for the configured key", async () => {
    const key = await get(`/${INDEXNOW_KEY}.txt`);
    assert.equal(key.response.status, 200);
    assert.equal(key.text, INDEXNOW_KEY);
    assert.equal(key.response.headers.get("x-robots-tag"), "noindex");
    assert.match(key.response.headers.get("content-type") ?? "", /^text\/plain/u);
    assert.equal((await get("/someone-elses-key.txt")).response.status, 404);
    assert.equal((await get(`/${INDEXNOW_KEY.toUpperCase()}.txt`)).response.status, 404);
    const robots = await get("/robots.txt");
    assert.equal(robots.response.status, 200);
    assert.match(robots.text, /Sitemap:/iu);
  });

  test("/_bw/revalidate needs x-bw-internal: 1 and a valid body", async () => {
    const body = JSON.stringify({ slugs: [POST] });
    assert.equal((await get("/_bw/revalidate", { method: "POST", body })).response.status, 404);
    for (const method of ["GET", "OPTIONS", "PUT", "DELETE"]) {
      const other = await get("/_bw/revalidate", { method, headers: { "x-bw-internal": "1" } });
      assert.equal(other.response.status, 404, method);
    }
    const ok = await get("/_bw/revalidate", { method: "POST", body, headers: { "x-bw-internal": "1", "content-type": "application/json" } });
    assert.equal(ok.response.status, 200);
    assert.deepEqual(JSON.parse(ok.text).revalidated, ["/", "/blog", "/ai", `/blog/${POST}`, "/sitemap.xml", "/blog/rss.xml"]);
    const bad = await get("/_bw/revalidate", { method: "POST", body: '{"slugs":["Not A Slug"]}', headers: { "x-bw-internal": "1" } });
    assert.equal(bad.response.status, 400);
    const after = await get(`/blog/${POST}`);
    assert.equal(publishedMarker(after.text), STORED_UPDATED_AT);
  });
});

describe("standalone server with BLOG_MAX_POSTS=1 (a list cap, not a site cap)", () => {
  let capped;
  let cappedBase;
  let cappedOutput = "";

  before(async () => {
    const port = await freePort();
    cappedBase = `http://127.0.0.1:${port}`;
    capped = spawn(process.execPath, ["start.mjs"], {
      cwd: root,
      env: {
        ...process.env,
        BLOG_SOURCE: "fixtures",
        BLOG_FIXTURES_DIR: path.join(root, "test", "fixtures", "blog"),
        BLOG_MAX_POSTS: "1",
        PORTFOLIO_BIND: "127.0.0.1",
        PORT: String(port),
        PORTFOLIO_WARMUP: "0",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    capped.stdout.on("data", (chunk) => (cappedOutput += chunk));
    capped.stderr.on("data", (chunk) => (cappedOutput += chunk));
    const deadline = Date.now() + 30_000;
    for (;;) {
      try {
        if ((await fetch(`${cappedBase}/_bw/health`)).ok) return;
      } catch {
        // not listening yet
      }
      if (capped.exitCode !== null || Date.now() > deadline) throw new Error(`the capped server did not start:\n${cappedOutput}`);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  });

  after(() => {
    capped?.kill("SIGTERM");
  });

  const fetchCapped = async (pathname) => {
    const response = await fetch(`${cappedBase}${pathname}`, { redirect: "manual" });
    return { response, text: await response.text() };
  };

  test("a post beyond the list still renders, with its media, its redirect and its sitemap entry", async () => {
    const blog = await fetchCapped("/blog");
    assert.ok(!blog.text.includes(`href="/blog/${POST}"`), "the capped list leaves it out");
    const article = await fetchCapped(`/blog/${POST}`);
    assert.equal(article.response.status, 200);
    assert.equal(publishedMarker(article.text), STORED_UPDATED_AT);
    const media = await fetchCapped(`/blog-media/${POST}/hero-de938de3de85.svg`);
    assert.equal(media.response.status, 200);
    const renamed = await fetchCapped("/blog/agent-least-privilege-field-guide");
    assert.equal(renamed.response.status, 308);
    const sitemap = await fetchCapped("/sitemap.xml");
    assert.ok(sitemap.text.includes(`/blog/${POST}</loc>`));
    assert.equal((await fetchCapped("/blog/withdrawn-post")).response.status, 410);
  });
});
