/**
 * The work showcase (src/lib/work.ts), the community list (src/lib/community.ts) and the display
 * helpers the article page uses (src/lib/post-display.ts).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { COMMUNITY, COMMUNITY_GROUPS, HUB_COMMUNITY_LIMIT, communityFor, communityIn } from "../src/lib/community.ts";
import { EDITORIAL_UPDATED, meetsEditorialStandards, reportErrorHref } from "../src/lib/editorial.ts";
import { seriesParts, wasUpdated } from "../src/lib/post-display.ts";
import {
  CAREER_START,
  CAREER_START_LABEL,
  CERTIFICATIONS,
  EXPERIENCE,
  MIGRATION,
  certificationCounts,
  isActive,
  yearsSince,
} from "../src/lib/profile.ts";
import { TOPIC_IDS, TOPICS } from "../src/lib/topics.ts";
import { OPEN_SOURCE, WORK, WORK_SHOTS, workSrc, workSrcSet } from "../src/lib/work.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("work showcase", () => {
  test("three apps, each with a tagline, three highlights, a stack and a live https link", () => {
    assert.deepEqual(
      WORK.map((item) => item.id),
      ["roadtrip-copilot", "entra-permissions-analyzer", "external-id-lab"],
    );
    for (const item of WORK) {
      assert.equal(item.highlights.length, 3, item.id);
      assert.ok(item.tagline.length > 0 && item.stack.length > 0, item.id);
      assert.equal(new URL(item.url).protocol, "https:", item.id);
      assert.ok(item.shot.alt.length > 20, item.id);
    }
  });

  test("RoadTrip Copilot is invite-only without a code link; the others link their source", () => {
    const [roadtrip, analyzer, lab] = WORK;
    assert.equal(roadtrip.status, "Invite only");
    assert.equal(roadtrip.coldStart, true);
    assert.equal(roadtrip.source, undefined);
    assert.equal(analyzer.source, "https://github.com/stark3998/Entra-Privilege-Analyzer");
    assert.equal(lab.source, "https://github.com/stark3998/Entra-ExternalID-ReactJS-Sample");
    assert.equal(lab.url, "https://externalid.jatinmadan.com");
  });

  test("every screenshot width of its kind exists as WebP in public/work, and nothing else", () => {
    const expected = new Set<string>();
    for (const item of WORK) {
      for (const width of WORK_SHOTS[item.shot.kind].widths) {
        const file = `${item.id}-${width}.webp`;
        assert.ok(fs.existsSync(path.join(root, "public", "work", file)), file);
        expected.add(file);
      }
      const largest = WORK_SHOTS[item.shot.kind].width;
      assert.match(workSrcSet(item), new RegExp(`-${largest}\\.webp ${largest}w$`, "u"));
      assert.ok(workSrcSet(item).includes(workSrc(item)), item.id);
    }
    assert.deepEqual(fs.readdirSync(path.join(root, "public", "work")).sort(), [...expected].sort());
  });

  test("the apps that open on a narrow sign-in page are shown on a phone; the lab keeps its desktop shot", () => {
    assert.deepEqual(
      WORK.map((item) => [item.id, item.shot.kind]),
      [
        ["roadtrip-copilot", "phone"],
        ["entra-permissions-analyzer", "phone"],
        ["external-id-lab", "desktop"],
      ],
    );
    assert.equal(WORK_SHOTS.phone.width / WORK_SHOTS.phone.height, 390 / 844);
  });

  test("the copy names no employer tools and ties no app to client work", () => {
    const text = JSON.stringify(WORK);
    assert.doesNotMatch(text, /deloitte/iu);
    assert.doesNotMatch(text, /\bclient (?:demos?|work|engagements?|projects?)\b/iu);
    assert.doesNotMatch(text, /beta/iu);
  });

  test("the open-source list is an allowlist, each repository with its line, nothing private, scraped or from the day job", () => {
    const names = OPEN_SOURCE.map((repo) => repo.name);
    assert.equal(new Set(names.map((name) => name.toLowerCase())).size, names.length);
    for (const repo of OPEN_SOURCE) assert.ok(repo.blurb.length > 20 && repo.blurb.length < 240, repo.name);
    for (const excluded of [
      "JobSearch",
      "client-dossier",
      "Microsoft-Consultant",
      "agent-skills-sync",
      "Whatsapp-Scraper",
      "Instagram-Scraper",
      "Instagram",
      "Election",
      "Postman-API-Collections",
    ]) {
      assert.ok(!names.some((name) => name.toLowerCase() === excluded.toLowerCase()), excluded);
    }
    // The showcased apps have their own sections on /work.
    for (const item of WORK) if (item.source) assert.ok(!names.some((name) => item.source?.endsWith(`/${name}`)), item.id);
  });

  test("each topic hub lists work that exists", () => {
    const ids = new Set(WORK.map((item) => item.id));
    for (const topic of TOPICS) for (const id of topic.work) assert.ok(ids.has(id), `${topic.id}: ${id}`);
  });
});

describe("certifications", () => {
  const ON = new Date("2026-11-28T12:00:00Z");

  test("each links its Credly badge and has a self-hosted badge image, and public/badges holds nothing else", () => {
    const files = new Set<string>();
    for (const cert of CERTIFICATIONS) {
      assert.match(cert.url, /^https:\/\/www\.credly\.com\/badges\/[0-9a-f-]{36}\/public_url$/u, cert.title);
      assert.match(cert.image, /^\/badges\/[a-z0-9-]+\.webp$/u, cert.title);
      assert.ok(fs.existsSync(path.join(root, "public", cert.image)), cert.image);
      files.add(path.basename(cert.image));
    }
    assert.deepEqual(fs.readdirSync(path.join(root, "public", "badges")).sort(), [...files].sort());
  });

  test("dates are real: earned no later than they expire", () => {
    for (const cert of CERTIFICATIONS) {
      assert.ok(cert.earned >= 2018 && cert.earned <= 2026, cert.title);
      if (cert.expires) {
        assert.match(cert.expires, /^\d{4}-\d{2}-\d{2}$/u, cert.title);
        assert.ok(Number(cert.expires.slice(0, 4)) >= cert.earned, cert.title);
      }
    }
  });

  test("the role-based Microsoft certifications that lapsed are expired; the Fundamentals and Claude ones are current", () => {
    const expired = CERTIFICATIONS.filter((cert) => !isActive(cert, ON)).map((cert) => cert.title);
    assert.equal(expired.length, 8);
    assert.ok(expired.includes("Azure Solutions Architect Expert"));
    assert.ok(CERTIFICATIONS.filter((cert) => !isActive(cert, ON)).every((cert) => cert.program === "Microsoft" && cert.level !== "Fundamentals"));
    assert.deepEqual(certificationCounts(ON), {
      total: 13,
      microsoft: 11,
      claude: 2,
      active: 5,
      activeMicrosoft: 3,
      activeClaude: 2,
      expired: 8,
      expiredMicrosoft: 8,
    });
    // A certification is current through its expiry day.
    assert.equal(isActive({ expires: "2027-08-04" }, new Date("2027-08-04T23:00:00Z")), true);
    assert.equal(isActive({ expires: "2027-08-04" }, new Date("2027-08-05T00:00:01Z")), false);
  });
});

describe("the record", () => {
  test("years of experience count whole years from the first Deloitte role", () => {
    assert.equal(CAREER_START, "2020-01");
    assert.equal(CAREER_START_LABEL, "January 2020");
    assert.equal(yearsSince(CAREER_START, new Date("2026-11-28T00:00:00Z")), 6);
    assert.equal(yearsSince(CAREER_START, new Date("2026-12-31T00:00:00Z")), 6);
    assert.equal(yearsSince(CAREER_START, new Date("2027-01-01T00:00:00Z")), 7);
    const deloitte = EXPERIENCE.find((group) => group.company === "Deloitte");
    assert.match(deloitte?.overallPeriod ?? "", /^Jan 2020/u);
  });

  test("the migration is stated once: a workstream directed, for about 2,000 application instances", () => {
    const [current] = EXPERIENCE[0].roles;
    assert.ok(current.highlights[0].startsWith(MIGRATION.line));
    assert.match(MIGRATION.line, /workstream/u);
    const intro = TOPICS.find((topic) => topic.id === "identity")?.intro ?? "";
    assert.doesNotMatch(intro, /leading Okta-to-Entra migration/u);
  });

  test("internships are titled as internships", () => {
    const titles = EXPERIENCE.flatMap((group) => group.roles.map((role) => `${group.company}: ${role.title}`));
    assert.ok(titles.includes("ZS: Business Technology Solutions Associate Consultant Intern"));
    assert.ok(titles.includes("Indian Institute of Technology, Bombay: Azure Architect Intern"));
  });
});

describe("community", () => {
  test("every resource is a distinct https link with a name, a description and a group", () => {
    const groups = new Set(COMMUNITY_GROUPS.map((group) => group.id));
    for (const resource of COMMUNITY) {
      assert.equal(new URL(resource.url).protocol, "https:", resource.name);
      assert.ok(resource.name.trim().length > 0 && resource.description.trim().length > 0, resource.name);
      assert.ok(groups.has(resource.group), resource.name);
      assert.equal(new Set(resource.topics).size, resource.topics.length, resource.name);
    }
    assert.equal(new Set(COMMUNITY.map((resource) => resource.url)).size, COMMUNITY.length);
    assert.ok(COMMUNITY.some((resource) => resource.url === "https://merill.net/"));
    assert.ok(COMMUNITY.some((resource) => resource.url === "https://entra.news/"));
    for (const group of COMMUNITY_GROUPS) assert.ok(communityIn(group.id).length > 0, group.id);
  });

  test("an MVP status the research could not confirm is not claimed", () => {
    const chronlund = COMMUNITY.find((resource) => resource.name === "Daniel Chronlund");
    assert.equal(chronlund?.author, "Daniel Chronlund");
    for (const resource of COMMUNITY) assert.doesNotMatch(resource.author ?? "", /confirm|not identified/iu, resource.name);
  });

  test("each hub offers 2 to 5 resources on its topic, closest matches first, at most one newsletter", () => {
    for (const id of TOPIC_IDS) {
      const picks = communityFor(id);
      assert.ok(picks.length >= 2 && picks.length <= HUB_COMMUNITY_LIMIT, `${id}: ${picks.length}`);
      assert.ok(picks.every((resource) => resource.topics.includes(id)), id);
      assert.ok(picks.filter((resource) => resource.group === "news").length <= 1, id);
      const ranks = picks.map((resource) => resource.topics.indexOf(id));
      assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), id);
    }
    assert.deepEqual(
      communityFor("identity").map((resource) => resource.name),
      [
        "Entra.News (weekly newsletter) and Entra.Chat (podcast)",
        "Graph Permissions Explorer",
        "Thomas Naunheim",
        "Jan Bakker",
        "Dirk-jan Mollema",
      ],
    );
  });
});

describe("editorial standards", () => {
  test("the page carries a real date", () => {
    assert.match(EDITORIAL_UPDATED, /^\d{4}-\d{2}-\d{2}$/u);
    assert.ok(!Number.isNaN(Date.parse(EDITORIAL_UPDATED)));
  });

  test("only a current article that cites its sources claims the standards", () => {
    const cited = [{ id: "s1", title: "Agent ID", url: "https://learn.microsoft.com/en-us/entra/agent-id/" }];
    assert.equal(meetsEditorialStandards({ schemaVersion: 2, citations: cited }), true);
    // Posts migrated from the earlier pipeline are v2 documents without citations.
    assert.equal(meetsEditorialStandards({ schemaVersion: 2, citations: [] }), false);
    assert.equal(meetsEditorialStandards({ schemaVersion: 1, citations: cited }), false);
  });

  test("Report an error writes to the author about the article, its title and address filled in", () => {
    const href = reportErrorHref("Agents & identity", "https://jatinmadan.com/blog/a-post");
    const url = new URL(href);
    assert.equal(url.protocol, "mailto:");
    assert.equal(url.pathname, "jatinmadan39@gmail.com");
    assert.equal(url.searchParams.get("subject"), "Correction: Agents & identity");
    assert.match(url.searchParams.get("body") ?? "", /^Article: https:\/\/jatinmadan\.com\/blog\/a-post\n/u);
  });
});

describe("article dates and series", () => {
  test("an update on a later day is shown; the same day, or none, is not", () => {
    assert.equal(wasUpdated({ publishedAt: "2026-11-20T15:00:00Z", updatedAt: "2026-11-24T09:30:00Z" }), true);
    assert.equal(wasUpdated({ publishedAt: "2026-11-28T04:16:55Z", updatedAt: "2026-11-28T04:16:55Z" }), false);
    assert.equal(wasUpdated({ publishedAt: "2026-11-28T04:16:55Z", updatedAt: "2026-11-28T18:00:00Z" }), false);
    assert.equal(wasUpdated({ publishedAt: "2026-11-28T04:16:55Z" }), false);
    assert.equal(wasUpdated({ publishedAt: "2026-11-28T04:16:55Z", updatedAt: "2026-11-01T00:00:00Z" }), false);
  });

  test("the series parts are the rendered posts of the same series, in part order", () => {
    const series = (part: number) => ({ id: "agent-identity", title: "Agent identity", part, total: 4 });
    const posts = [
      { slug: "p3", series: series(3), publishedAt: "2026-11-25T00:00:00Z" },
      { slug: "other", publishedAt: "2026-11-24T00:00:00Z" },
      { slug: "p1", series: series(1), publishedAt: "2026-11-01T00:00:00Z" },
      { slug: "p2", series: series(2), publishedAt: "2026-11-10T00:00:00Z" },
    ];
    assert.deepEqual(
      seriesParts({ slug: "p2", series: series(2) }, posts).map((p) => p.slug),
      ["p1", "p2", "p3"],
    );
    assert.deepEqual(seriesParts({ slug: "other" }, posts), []);
  });
});
