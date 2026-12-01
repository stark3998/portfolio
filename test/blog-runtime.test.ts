/**
 * The request-time blog: loading from a document source (only changed documents are read, a broken
 * document keeps its last good version, the post-count floor), the in-process cache (TTL, one load
 * at a time, last good data, invalidation), the bw-updated-at marker Blog Writer polls for and the
 * content date readers and search engines see.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { contentModified, processDocument, processDocuments } from "../src/lib/blog-normalize.ts";
import { BlogDataError, fixtureDocumentSource, loadBlogData, newestFirst, readArchivedPost } from "../src/lib/blog-sync.ts";
import type { BlogData, LoadOptions } from "../src/lib/blog-sync.ts";
import type { DocumentSource } from "../src/lib/blog-types.ts";
import { renderableVersionsQuery, versionDetails } from "../src/lib/cosmos.ts";
import { publishedMarker, PUBLISHED_MARKER_NAME } from "../src/lib/published-marker.ts";
import { RefreshingCache } from "../src/lib/refreshing-cache.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixturesDir = path.join(root, "test", "fixtures", "blog");
const NOW = new Date("2026-11-26T20:00:00Z");
const documents = JSON.parse(fs.readFileSync(path.join(fixturesDir, "documents.json"), "utf8")) as Array<Record<string, unknown>>;
const byId = (id: string) => structuredClone(documents.find((doc) => doc.id === id) as Record<string, unknown>);

type Logged = { level: "info" | "warn" | "error"; message: string };

function recorder() {
  const lines: Logged[] = [];
  return {
    lines,
    log: {
      info: (message: string) => lines.push({ level: "info", message }),
      warn: (message: string) => lines.push({ level: "warn", message }),
      error: (message: string) => lines.push({ level: "error", message }),
    },
  };
}

/** An in-memory Cosmos DB stand-in: documents carry an _etag that changes on every write. */
function memorySource(initial: Array<Record<string, unknown>>) {
  const store = new Map<string, Record<string, unknown>>();
  let etag = 0;
  const write = (doc: Record<string, unknown>) => store.set(doc.id as string, { ...doc, _etag: `"${++etag}"` });
  initial.forEach(write);
  const reads: string[][] = [];
  const source: DocumentSource = {
    description: "memory",
    async listRenderable(now, maxPosts) {
      const stamp = now.toISOString().replace(/\.\d{3}Z$/u, "Z");
      const renderable = [...store.values()]
        .filter((doc) => (doc.status === "published" || doc.schemaVersion === undefined) && typeof doc.publishedAt === "string" && doc.publishedAt <= stamp)
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
      return (maxPosts > 0 ? renderable.slice(0, maxPosts) : renderable).map((doc) => ({ id: doc.id as string, version: doc._etag as string }));
    },
    async readDocuments(ids) {
      reads.push([...ids].sort());
      return ids.flatMap((id) => (store.has(id) ? [structuredClone(store.get(id))] : []));
    },
    async readRedirects() {
      return [...store.values()].filter((doc) => doc.status === "redirect").map((doc) => structuredClone(doc));
    },
    async listUnpublished() {
      return [...store.values()].filter((doc) => doc.status === "unpublished").map((doc) => doc.id as string);
    },
  };
  return { source, write, remove: (id: string) => store.delete(id), reads };
}

const v2Ids = ["least-privilege-tool-calls-for-ai-agents", "code-blocks-callouts-and-tables"];

function options(source: DocumentSource, log: LoadOptions["log"], previous?: BlogData, extra: Partial<LoadOptions> = {}): LoadOptions {
  return { source, sourceName: "cosmos", container: "published-blogs", maxPosts: 50, allowPostDrop: false, now: NOW, previous, log, ...extra };
}

describe("loading the blog", () => {
  test("the fixtures load like the old build: posts, redirects and every asset by site path", async () => {
    const { log, lines } = recorder();
    const { data, read } = await loadBlogData({ ...options(fixtureDocumentSource(fixturesDir), log), sourceName: "fixtures", container: "fixtures" });
    assert.deepEqual(
      data.posts.map((post) => post.slug),
      [
        "code-blocks-callouts-and-tables",
        "least-privilege-tool-calls-for-ai-agents",
        "evidence-before-an-agent-goes-live",
        "legacy-azure-policy-notes",
      ]
    );
    assert.equal(read, 4);
    assert.deepEqual(data.redirects.map((redirect) => [redirect.slug, redirect.redirectTo]), [
      ["agent-least-privilege-field-guide", "least-privilege-tool-calls-for-ai-agents"],
    ]);
    // The tombstone: its address answers 410 Gone. A redirect stub or a future post is not one.
    assert.deepEqual([...data.unpublished], ["withdrawn-post"]);
    assert.equal(data.counts.unpublished, 1);
    // Width variants and hero crops are assets like any other: served by path.
    assert.equal(data.assets.size, 18);
    for (const [sitePath, asset] of data.assets) {
      assert.equal(sitePath, `/blog-media/${asset.blob}`);
      assert.ok(asset.blob.startsWith(`${asset.slug}/`));
    }
    // Blog Writer's renditions as it publishes them (a 1x1 crop of 1024 px included): nothing to fix,
    // so nothing is logged at every start.
    assert.deepEqual(lines.filter((line) => line.level !== "info"), []);
    // Same result as processing the whole set at once.
    const all = readAll();
    const processed = processDocuments(all.renderable, all.redirects, NOW);
    assert.deepEqual(data.posts, processed.posts);
    assert.deepEqual(data.redirects, processed.redirects);
  });

  test("BLOG_MAX_POSTS keeps the newest posts in the lists; the rest stay published, in the archive", async () => {
    const { log } = recorder();
    const source = fixtureDocumentSource(fixturesDir);
    const { data, read } = await loadBlogData({ ...options(source, log), maxPosts: 1 });
    assert.deepEqual(data.posts.map((post) => post.slug), ["code-blocks-callouts-and-tables"]);
    assert.equal(read, 1, "only the listed post is read and processed");
    assert.deepEqual(
      [...data.archive.keys()],
      ["least-privilege-tool-calls-for-ai-agents", "evidence-before-an-agent-goes-live", "legacy-azure-policy-notes"]
    );
    // The sitemap's date for an archived post is its content date: here, the day of its correction.
    assert.equal(data.archive.get("least-privilege-tool-calls-for-ai-agents")?.contentDate, "2026-11-24T00:00:00Z");
    // A renamed slug whose target is archived still redirects (the target renders on demand).
    assert.deepEqual(data.redirects.map((redirect) => [redirect.slug, redirect.redirectTo]), [
      ["agent-least-privilege-field-guide", "least-privilege-tool-calls-for-ai-agents"],
    ]);
  });

  test("an archived post is read, validated and sanitized on demand, with its media", async () => {
    const { log } = recorder();
    const source = fixtureDocumentSource(fixturesDir);
    const { data } = await loadBlogData({ ...options(source, log), maxPosts: 1 });
    const entry = data.archive.get("least-privilege-tool-calls-for-ai-agents");
    assert.ok(entry);
    const archived = await readArchivedPost(source, entry, NOW, log);
    assert.equal(archived?.post.slug, "least-privilege-tool-calls-for-ai-agents");
    assert.equal(archived?.post.updatedAt, "2026-11-24T00:00:00Z");
    assert.ok(archived?.assets.some((asset) => asset.path.startsWith("/blog-media/least-privilege-tool-calls-for-ai-agents/")));
    assert.doesNotMatch(archived?.post.htmlContent ?? "", /<script/iu);
    // Gone since the list was taken: nothing renders.
    assert.equal(await readArchivedPost(source, { id: "not-a-post", version: "x" }, NOW, log), null);
  });

  test("an archived document that violates the contract does not render", async () => {
    const memory = memorySource(v2Ids.map(byId));
    const { log, lines } = recorder();
    const { data } = await loadBlogData(options(memory.source, log, undefined, { maxPosts: 1 }));
    const broken = byId("least-privilege-tool-calls-for-ai-agents");
    broken.title = 42;
    memory.write(broken);
    const entry = data.archive.get("least-privilege-tool-calls-for-ai-agents");
    assert.ok(entry);
    assert.equal(await readArchivedPost(memory.source, entry, NOW, log), null);
    assert.ok(lines.some((line) => line.level === "error" && line.message.includes("contract violation")));
  });

  test("what Blog Writer should fix in a post that still renders is logged as a warning, once per version", async () => {
    const doc = byId("evidence-before-an-agent-goes-live");
    const wide = (doc.assets as Array<Record<string, unknown>>).find((asset) => asset.crop === "16x9");
    Object.assign(wide ?? {}, { width: 1024, height: 576 });
    const memory = memorySource([doc]);
    const { lines, log } = recorder();
    const first = await loadBlogData(options(memory.source, log));
    assert.ok(first.data.postsBySlug.has("evidence-before-an-agent-goes-live"));
    const warnings = () => lines.filter((line) => line.level === "warn").map((line) => line.message);
    assert.equal(warnings().length, 1);
    assert.match(warnings()[0], /16x9 hero crop .* is 1024 px wide/u);
    await loadBlogData(options(memory.source, log, first.data));
    assert.equal(warnings().length, 1, "an unchanged document is not processed again");
  });

  test("a second load reads only the documents whose version changed", async () => {
    const memory = memorySource(v2Ids.map(byId));
    const { log } = recorder();
    const first = await loadBlogData(options(memory.source, log));
    assert.equal(first.read, 2);
    const second = await loadBlogData(options(memory.source, log, first.data));
    assert.equal(second.read, 0);
    assert.equal(second.changed, false);
    assert.equal(second.data.posts[0], first.data.posts[0], "unchanged posts are reused, not processed again");

    const edited = byId("code-blocks-callouts-and-tables");
    edited.title = "Code blocks, callouts and tables (revised)";
    edited.updatedAt = "2026-11-26T08:00:00Z";
    memory.write(edited);
    const third = await loadBlogData(options(memory.source, log, second.data));
    assert.equal(third.read, 1);
    assert.equal(third.changed, true);
    assert.deepEqual(memory.reads.at(-1), ["code-blocks-callouts-and-tables"]);
    assert.equal(third.data.postsBySlug.get("code-blocks-callouts-and-tables")?.title, "Code blocks, callouts and tables (revised)");
    assert.equal(third.data.postsBySlug.get("code-blocks-callouts-and-tables")?.documentUpdatedAt, "2026-11-26T08:00:00Z");
  });

  test("an unpublished document disappears with its media, and its slug is gone until it is published again", async () => {
    const memory = memorySource(v2Ids.map(byId));
    const { log } = recorder();
    const first = await loadBlogData(options(memory.source, log));
    assert.equal(first.data.unpublished.size, 0);
    memory.write({ ...byId("withdrawn-post"), id: "code-blocks-callouts-and-tables", slug: "code-blocks-callouts-and-tables" });
    const second = await loadBlogData(options(memory.source, log, first.data));
    assert.deepEqual(second.data.posts.map((post) => post.slug), ["least-privilege-tool-calls-for-ai-agents"]);
    assert.ok([...second.data.assets.keys()].every((sitePath) => !sitePath.includes("code-blocks-callouts-and-tables")));
    assert.deepEqual([...second.data.unpublished], ["code-blocks-callouts-and-tables"]);
    assert.equal(second.changed, true);

    memory.write(byId("code-blocks-callouts-and-tables"));
    const third = await loadBlogData(options(memory.source, log, second.data));
    assert.ok(third.data.postsBySlug.has("code-blocks-callouts-and-tables"));
    assert.equal(third.data.unpublished.size, 0);
  });

  test("only a tombstone whose id is a contract slug, and whose slug neither renders nor redirects, is gone", async () => {
    const memory = memorySource([
      ...v2Ids.map(byId),
      byId("agent-least-privilege-field-guide"),
      { ...byId("withdrawn-post"), id: "Not A Slug", slug: "Not A Slug" },
      byId("withdrawn-post"),
    ]);
    const { log } = recorder();
    // The store cannot hold two documents with one id; a source that lists one anyway is not believed.
    const listed = memory.source.listUnpublished;
    memory.source.listUnpublished = async () => [...(await listed()), "least-privilege-tool-calls-for-ai-agents", "agent-least-privilege-field-guide"];
    const { data } = await loadBlogData(options(memory.source, log));
    assert.deepEqual([...data.unpublished], ["withdrawn-post"]);
  });

  test("a contract violation is never rendered; an earlier good version stays", async () => {
    const memory = memorySource(v2Ids.map(byId));
    const { lines, log } = recorder();
    const first = await loadBlogData(options(memory.source, log));
    const good = first.data.postsBySlug.get("least-privilege-tool-calls-for-ai-agents");

    const broken = byId("least-privilege-tool-calls-for-ai-agents");
    broken.title = "<script>alert(1)</script>";
    memory.write(broken);
    const second = await loadBlogData(options(memory.source, log, first.data));
    assert.equal(second.data.postsBySlug.get("least-privilege-tool-calls-for-ai-agents"), good);
    assert.equal(second.data.counts.kept, 1);
    assert.ok(lines.some((line) => line.level === "error" && line.message.includes("/title")));
    assert.ok(lines.some((line) => line.level === "warn" && line.message.includes("last good version")));

    // Logged once per version, not on every load.
    const before = lines.length;
    const third = await loadBlogData(options(memory.source, log, second.data));
    assert.equal(third.read, 0);
    assert.equal(third.data.postsBySlug.get("least-privilege-tool-calls-for-ai-agents"), good);
    assert.equal(lines.length, before);

    // A new document that violates the contract renders nothing; the others still render.
    const fresh = memorySource([broken, byId("code-blocks-callouts-and-tables")]);
    const cold = await loadBlogData(options(fresh.source, log));
    assert.deepEqual(cold.data.posts.map((post) => post.slug), ["code-blocks-callouts-and-tables"]);
    assert.equal(cold.data.counts.invalid, 1);
  });

  test("a sharp drop in the post count fails the load (the cache keeps the last good data)", async () => {
    const memory = memorySource(v2Ids.map(byId));
    const { log } = recorder();
    const first = await loadBlogData(options(memory.source, log));
    memory.remove("least-privilege-tool-calls-for-ai-agents");
    memory.remove("code-blocks-callouts-and-tables");
    await assert.rejects(loadBlogData(options(memory.source, log, first.data)), BlogDataError);
    const accepted = await loadBlogData(options(memory.source, log, first.data, { allowPostDrop: true }));
    assert.equal(accepted.data.posts.length, 0);
    // A fresh process needs at least one post.
    await assert.rejects(loadBlogData(options(memory.source, log)), BlogDataError);
  });
});

function readAll() {
  const stamp = NOW.toISOString().replace(/\.\d{3}Z$/u, "Z");
  return {
    renderable: documents.filter(
      (doc) => (doc.status === "published" || doc.schemaVersion === undefined) && typeof doc.publishedAt === "string" && doc.publishedAt <= stamp
    ),
    redirects: documents.filter((doc) => doc.status === "redirect"),
  };
}

describe("bw-updated-at marker", () => {
  test("is the document's updatedAt exactly as stored", async () => {
    const { log } = recorder();
    const { data } = await loadBlogData({ ...options(fixtureDocumentSource(fixturesDir), log), sourceName: "fixtures" });
    for (const post of data.posts) {
      const stored = documents.find((doc) => doc.id === post.slug)?.updatedAt;
      assert.equal(typeof stored, "string");
      assert.equal(post.documentUpdatedAt, stored);
      assert.deepEqual(publishedMarker(post), { [PUBLISHED_MARKER_NAME]: stored });
    }
    // Legacy timestamps are normalized for display, but the marker keeps the stored text.
    const legacy = data.postsBySlug.get("legacy-azure-policy-notes");
    assert.equal(legacy?.documentUpdatedAt, "2026-08-17T10:00:00.123456+00:00");
    assert.equal(PUBLISHED_MARKER_NAME, "bw-updated-at");
  });

  test("follows a republish on the next load", async () => {
    const memory = memorySource(v2Ids.map(byId));
    const { log } = recorder();
    const first = await loadBlogData(options(memory.source, log));
    const republished = byId("least-privilege-tool-calls-for-ai-agents");
    republished.updatedAt = "2026-11-26T19:59:59Z";
    memory.write(republished);
    const second = await loadBlogData(options(memory.source, log, first.data));
    const post = second.data.postsBySlug.get("least-privilege-tool-calls-for-ai-agents");
    assert.ok(post);
    assert.deepEqual(publishedMarker(post), { "bw-updated-at": "2026-11-26T19:59:59Z" });
    // A write that changes no content (a re-render) moves the marker, not the date readers see.
    assert.equal(post.updatedAt, "2026-11-24T00:00:00Z");
  });
});

describe("the content date", () => {
  test("is the newest of publishedAt and the corrections, never the document's last write", () => {
    assert.equal(contentModified({ publishedAt: "2026-11-20T15:00:00Z" }), "2026-11-20T15:00:00Z");
    assert.equal(
      contentModified({ publishedAt: "2026-11-20T15:00:00Z", corrections: [{ date: "2026-11-20" }] }),
      "2026-11-20T15:00:00Z",
    );
    assert.equal(
      contentModified({
        publishedAt: "2026-11-20T15:00:00Z",
        corrections: [{ date: "2026-11-22" }, { date: "2026-11-24" }],
      }),
      "2026-11-24T00:00:00Z",
    );
    // A document's contentModifiedAt wins.
    assert.equal(
      contentModified({ publishedAt: "2026-11-20T15:00:00Z", contentModifiedAt: "2026-11-27T10:00:00Z", corrections: [] }),
      "2026-11-27T10:00:00Z",
    );
  });

  test("is contentModifiedAt when the document has it: a dated note about a minor edit moves nothing", () => {
    // A credit added on the 24th, after the last substantive change on the 21st.
    assert.equal(
      contentModified({
        publishedAt: "2026-11-20T15:00:00Z",
        contentModifiedAt: "2026-11-21T09:00:00Z",
        corrections: [{ date: "2026-11-24" }],
      }),
      "2026-11-21T09:00:00Z",
    );
    // Never earlier than publishedAt: a value before it is ignored.
    assert.equal(
      contentModified({ publishedAt: "2026-11-20T15:00:00Z", contentModifiedAt: "2026-11-19T00:00:00Z" }),
      "2026-11-20T15:00:00Z",
    );
  });

  test("the contract accepts contentModifiedAt in its timestamp form, and the post's content date is it", () => {
    const doc = byId("least-privilege-tool-calls-for-ai-agents");
    doc.contentModifiedAt = "2026-11-21T09:00:00Z";
    const { post, errors } = processDocument(doc, NOW);
    assert.deepEqual(errors, []);
    // Not the day of the correction (the 24th): it did not move contentModifiedAt.
    assert.equal(post?.updatedAt, "2026-11-21T09:00:00Z");
    // The publish marker stays the document's last write.
    assert.equal(post?.documentUpdatedAt, doc.updatedAt);

    for (const value of ["2026-11-21", "2026-11-21T09:00:00.000Z", "2026-11-21T09:00:00+00:00"]) {
      const malformed = byId("least-privilege-tool-calls-for-ai-agents");
      malformed.contentModifiedAt = value;
      const result = processDocument(malformed, NOW);
      assert.equal(result.post, undefined, value);
      assert.ok(result.errors.some((error) => error.includes("/contentModifiedAt")), result.errors.join("\n"));
    }
  });

  test("a legacy document's content date is its publication, whatever its last write", () => {
    const legacy = byId("legacy-azure-policy-notes");
    legacy.updatedAt = "2026-11-25T08:00:00.000000+00:00";
    const { post } = processDocument(legacy, NOW);
    assert.equal(post?.publishedAt, "2026-08-17T10:00:00Z");
    assert.equal(post?.updatedAt, "2026-08-17T10:00:00Z");
    assert.equal(post?.documentUpdatedAt, "2026-11-25T08:00:00.000000+00:00");
  });

  test("an archived post's sitemap date takes contentModifiedAt from the version list", async () => {
    assert.match(renderableVersionsQuery(NOW, 0).query, /\bc\.contentModifiedAt\b/u);
    assert.deepEqual(versionDetails({ publishedAt: "2026-11-20T15:00:00Z", contentModifiedAt: "2026-11-21T09:00:00Z" }), {
      publishedAt: "2026-11-20T15:00:00Z",
      contentModifiedAt: "2026-11-21T09:00:00Z",
    });
    // A version row is not validated: anything but the contract's timestamp form is left out.
    assert.equal(versionDetails({ contentModifiedAt: "yesterday" }).contentModifiedAt, undefined);
    assert.equal(versionDetails({ contentModifiedAt: 1764000000 }).contentModifiedAt, undefined);

    const edited = byId("least-privilege-tool-calls-for-ai-agents");
    edited.contentModifiedAt = "2026-11-21T09:00:00Z";
    const docs = [byId("code-blocks-callouts-and-tables"), edited];
    const source: DocumentSource = {
      description: "version rows",
      async listRenderable() {
        return newestFirst(docs).map((doc) => ({ id: doc.id as string, version: String(doc.updatedAt), ...versionDetails(doc) }));
      },
      async readDocuments(ids) {
        return docs.filter((doc) => ids.includes(doc.id as string)).map((doc) => structuredClone(doc));
      },
      async readRedirects() {
        return [];
      },
      async listUnpublished() {
        return [];
      },
    };
    const { log } = recorder();
    const { data } = await loadBlogData(options(source, log, undefined, { maxPosts: 1 }));
    assert.deepEqual([...data.archive.keys()], ["least-privilege-tool-calls-for-ai-agents"]);
    assert.equal(data.archive.get("least-privilege-tool-calls-for-ai-agents")?.contentDate, "2026-11-21T09:00:00Z");
  });
});

/** A promise the test resolves or rejects by hand. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("in-process cache", () => {
  function setup(serveStale = false) {
    let now = 0;
    const loads: Array<ReturnType<typeof deferred<string>>> = [];
    const previousValues: Array<string | undefined> = [];
    const errors: Array<{ fallback: boolean }> = [];
    const cache = new RefreshingCache<string>({
      load: (previous) => {
        previousValues.push(previous);
        const next = deferred<string>();
        loads.push(next);
        return next.promise;
      },
      ttlMs: 60_000,
      retryAfterFailureMs: 15_000,
      serveStale,
      onError: (_error, fallback) => errors.push({ fallback }),
      now: () => now,
    });
    return { cache, loads, previousValues, errors, advance: (ms: number) => (now += ms) };
  }

  test("one load serves concurrent callers, then the value is fresh for the TTL", async () => {
    const { cache, loads, advance } = setup();
    const a = cache.get();
    const b = cache.get();
    assert.equal(loads.length, 1);
    loads[0].resolve("v1");
    assert.deepEqual(await Promise.all([a, b]), ["v1", "v1"]);
    advance(59_999);
    assert.equal(await cache.get(), "v1");
    assert.equal(loads.length, 1);
    advance(1);
    const c = cache.get();
    assert.equal(loads.length, 2);
    loads[1].resolve("v2");
    assert.equal(await c, "v2");
  });

  test("a failed reload keeps the last good value, logs, and retries after the backoff", async () => {
    const { cache, loads, errors, advance, previousValues } = setup();
    const first = cache.get();
    loads[0].resolve("good");
    await first;
    advance(60_000);
    const second = cache.get();
    loads[1].reject(new Error("Cosmos DB is down"));
    assert.equal(await second, "good");
    assert.deepEqual(errors, [{ fallback: true }]);
    assert.equal(previousValues[1], "good", "the load receives the last good value");
    advance(14_999);
    assert.equal(await cache.get(), "good");
    assert.equal(loads.length, 2);
    advance(1);
    void cache.get();
    assert.equal(loads.length, 3);
  });

  test("without a good value the error reaches the caller, then fails fast until the retry time", async () => {
    const { cache, loads, advance } = setup();
    const first = cache.get();
    loads[0].reject(new Error("no credentials"));
    await assert.rejects(first, /no credentials/u);
    await assert.rejects(cache.get(), /no credentials/u);
    assert.equal(loads.length, 1);
    advance(15_000);
    const retry = cache.get();
    assert.equal(loads.length, 2);
    loads[1].resolve("ok");
    assert.equal(await retry, "ok");
  });

  test("invalidate() makes the next call load again and wait, ignoring a load already running", async () => {
    const { cache, loads } = setup();
    const first = cache.get();
    loads[0].resolve("v1");
    await first;

    cache.invalidate();
    const afterPublish = cache.get();
    assert.equal(loads.length, 2, "a fresh value is not served after invalidate()");
    const running = loads[1];

    cache.invalidate(); // a second publish while the reload runs
    const latest = cache.get();
    assert.equal(loads.length, 3, "the running load started before the publish does not count");
    running.resolve("v2");
    loads[2].resolve("v3");
    assert.equal(await afterPublish, "v2");
    assert.equal(await latest, "v3");
    assert.equal(await cache.get(), "v3");
    assert.equal(loads.length, 3);
  });

  test("a slow older load never overwrites a newer value", async () => {
    const { cache, loads } = setup();
    const old = cache.get();
    cache.invalidate();
    const fresh = cache.get();
    loads[1].resolve("new");
    assert.equal(await fresh, "new");
    loads[0].resolve("old");
    assert.equal(await old, "old");
    assert.equal(await cache.get(), "new");
  });

  test("serveStale answers at once with an expired value and refreshes in the background", async () => {
    const { cache, loads, advance } = setup(true);
    const first = cache.get();
    loads[0].resolve("v1");
    await first;
    advance(60_000);
    assert.equal(await cache.get(), "v1");
    assert.equal(loads.length, 2);
    assert.equal(await cache.get(), "v1", "the background load is shared");
    assert.equal(loads.length, 2);
    loads[1].resolve("v2");
    await loads[1].promise;
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(await cache.get(), "v2");
  });
});
