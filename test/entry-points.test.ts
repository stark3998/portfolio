/**
 * The home page's ways in (src/lib/entry-points.ts): "Start here" picks the best-sourced current
 * article, and "Now tracking" dates the Ignite 2026 hub.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { START_HERE_MIN_CITATIONS, nowTracking, startHere } from "../src/lib/entry-points.ts";
import { IGNITE_2026_ANNOUNCEMENTS, IGNITE_2026_UPDATED } from "../src/lib/ignite2026.ts";

function cites(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: `s${i}`, title: `Source ${i}`, url: `https://learn.microsoft.com/${i}` }));
}

function post(slug: string, overrides: Record<string, unknown> = {}) {
  return {
    slug,
    title: `Title of ${slug}`,
    schemaVersion: 2 as const,
    citations: cites(START_HERE_MIN_CITATIONS),
    wordCount: 1000,
    publishedAt: "2026-11-20T00:00:00Z",
    ...overrides,
  };
}

describe("Start here", () => {
  test("the current-standard article that cites the most sources", () => {
    const start = startHere([
      post("thin", { citations: cites(2) }),
      post("legacy", { schemaVersion: 1, citations: cites(40) }),
      post("deep", { citations: cites(14) }),
      post("good", { citations: cites(8) }),
    ]);
    assert.deepEqual(start, { href: "/blog/deep", title: "Title of deep", kind: "article" });
  });

  test("ties go to the longer, then the newer article", () => {
    assert.equal(startHere([post("short"), post("long", { wordCount: 3000 })]).href, "/blog/long");
    assert.equal(
      startHere([post("older"), post("newer", { publishedAt: "2026-11-27T00:00:00Z" })]).href,
      "/blog/newer",
    );
  });

  test("without such an article, the Ignite 2026 hub", () => {
    assert.deepEqual(startHere([post("thin", { citations: cites(1) })]), {
      href: "/ignite-2026",
      title: "Microsoft Ignite 2026",
      kind: "hub",
    });
    assert.equal(startHere([]).href, "/ignite-2026");
  });
});

describe("Now tracking", () => {
  test("the Ignite 2026 hub with its articles and its newest change", () => {
    const tracking = nowTracking([
      { title: "Entra Agent ID after Ignite 2026", tags: [], publishedAt: "2026-11-21T10:00:00Z", updatedAt: "2026-11-26T08:00:00Z" },
      { title: "Sessions", tags: ["ignite-2026"], publishedAt: "2026-11-25T09:00:00Z" },
      { title: "Something else", tags: ["azure"], publishedAt: "2026-11-28T09:00:00Z" },
    ]);
    assert.equal(tracking.href, "/ignite-2026");
    assert.equal(tracking.articles, 2);
    // The newest Ignite post's change, or the day the tracker rows last changed when that is later.
    const tracker =
      IGNITE_2026_ANNOUNCEMENTS.length > 0 && IGNITE_2026_UPDATED ? Date.parse(`${IGNITE_2026_UPDATED}T00:00:00Z`) : 0;
    const newest = Math.max(Date.parse("2026-11-26T08:00:00Z"), tracker);
    assert.equal(tracking.updated?.toISOString(), new Date(newest).toISOString());
  });

  test("while the blog cannot be read: the link alone", () => {
    const tracking = nowTracking(null);
    assert.equal(tracking.articles, undefined);
    assert.equal(tracking.updated, undefined);
  });
});
