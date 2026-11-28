/**
 * The Ignite 2026 announcement tracker (src/lib/ignite2026.ts): the shipped rows are valid, every
 * row gets a stable anchor, and the hub is dated by its newest post or its last tracker change.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  IGNITE_2026_ANNOUNCEMENTS,
  IGNITE_2026_UPDATED,
  announcementAnchor,
  igniteHubUpdated,
  slugify,
  trackerProblems,
  type IgniteAnnouncement,
} from "../src/lib/ignite2026.ts";

const BOOK_OF_NEWS = { title: "Book of News", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" };

function row(overrides: Partial<IgniteAnnouncement> = {}): IgniteAnnouncement {
  return {
    product: "Microsoft Entra",
    feature: "Agent ID for local agents",
    status: "Preview",
    announced: "2026-11-18",
    sources: [BOOK_OF_NEWS],
    ...overrides,
  };
}

describe("Ignite 2026 tracker data", () => {
  test("the shipped rows pass every check (the list starts empty; the page then shows the posts only)", () => {
    assert.deepEqual(trackerProblems(IGNITE_2026_ANNOUNCEMENTS, IGNITE_2026_UPDATED), []);
    if (IGNITE_2026_ANNOUNCEMENTS.length === 0) assert.equal(IGNITE_2026_UPDATED, null);
  });

  test("each row's anchor comes from its product and feature, unless it sets its own", () => {
    assert.equal(slugify("Microsoft Entra Agent ID (local) — preview"), "microsoft-entra-agent-id-local-preview");
    assert.equal(slugify("Défense: Café"), "defense-cafe");
    assert.equal(announcementAnchor(row()), "microsoft-entra-agent-id-for-local-agents");
    assert.equal(announcementAnchor(row({ anchor: "entra-agent-id-local" })), "entra-agent-id-local");
  });

  test("a valid list has no problems", () => {
    const rows = [
      row({ relatedPost: "entra-agent-id-blueprints-pkce-mcp-consent" }),
      row({ feature: "MCP Server for Enterprise", status: "GA", sources: [BOOK_OF_NEWS, { title: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/entra/" }] }),
    ];
    assert.deepEqual(trackerProblems(rows, "2026-11-27"), []);
  });

  test("a note is short plain text", () => {
    assert.deepEqual(trackerProblems([row({ note: "Preview from January 2027" })], "2026-11-27"), []);
    const problems = trackerProblems(
      [
        row({ note: " " }),
        row({ feature: "Long note", note: "x".repeat(41) }),
        row({ feature: "Markup", note: "<b>soon</b>" }),
      ],
      "2026-11-27",
    );
    assert.equal(problems.length, 3, problems.join("\n"));
    assert.ok(problems.every((problem) => problem.includes("a note is plain text")), problems.join("\n"));
  });

  test("rows without an https source, with a bad date or a duplicate anchor are caught", () => {
    const problems = trackerProblems(
      [
        row({ sources: [] }),
        row({ feature: "Insecure", sources: [{ title: "Old link", url: "http://example.com/" }] }),
        row({ feature: "Bad date", announced: "2026-11-31" }),
        row({ feature: "Agent ID for local agents!" }),
        row({ feature: "Related", relatedPost: "Not A Slug" }),
        row({ feature: "Later", announced: "2026-12-02" }),
      ],
      "2026-11-27",
    );
    assert.ok(problems.some((p) => p.includes("at least one official source")));
    assert.ok(problems.some((p) => p.includes('"Old link" must be an https link')));
    assert.ok(problems.some((p) => p.includes("Bad date: announced must be a YYYY-MM-DD date")));
    assert.ok(problems.some((p) => p.includes("is used twice")));
    assert.ok(problems.some((p) => p.includes("relatedPost must be a post slug")));
    assert.ok(problems.some((p) => p.includes("announced after the list was last updated")));
  });

  test("rows need the day the list last changed", () => {
    assert.deepEqual(trackerProblems([row()], null), ["IGNITE_2026_UPDATED must be the YYYY-MM-DD day the rows last changed"]);
  });
});

describe("when the Ignite 2026 hub last changed", () => {
  const posts = [
    { title: "Entra Agent ID after Ignite 2026", tags: [], publishedAt: "2026-11-21T10:00:00Z", updatedAt: "2026-11-26T08:00:00Z" },
    { title: "Sessions to watch", tags: ["microsoft-ignite"], publishedAt: "2026-11-25T09:00:00Z" },
    { title: "Unrelated and newer", tags: ["azure"], publishedAt: "2026-11-28T09:00:00Z" },
  ];

  test("its newest Ignite post, published or updated", () => {
    assert.equal(igniteHubUpdated(posts, null)?.toISOString(), "2026-11-26T08:00:00.000Z");
  });

  test("or the tracker's last change, when that is later", () => {
    assert.equal(igniteHubUpdated(posts, "2026-11-27")?.toISOString(), "2026-11-27T00:00:00.000Z");
    assert.equal(igniteHubUpdated([], null), undefined);
  });
});
