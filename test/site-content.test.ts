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
  CAREER_BEFORE,
  CAREER_START,
  CAREER_START_LABEL,
  CERTIFICATIONS,
  CURRENT_ROLE,
  EDUCATION,
  EXAMS_PASSED,
  EMPLOYER,
  EXPERIENCE,
  FOCUS_AREAS,
  JOB_TITLES,
  MIGRATION,
  WORK_AREAS,
  certificationCounts,
  HERO_BADGES,
  examPassedSentence,
  headlineCredentials,
  heroBadges,
  isActive,
  periodYears,
  yearsSince,
} from "../src/lib/profile.ts";
import { TOPIC_IDS, TOPICS } from "../src/lib/topics.ts";
import { OPEN_SOURCE, WORK, WORK_SHOTS, workSrc, workSrcSet } from "../src/lib/work.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("work showcase", () => {
  test("three apps, each with a tagline, a story, a stack and a live https link", () => {
    assert.deepEqual(
      WORK.map((item) => item.id),
      ["roadtrip-copilot", "entra-permissions-analyzer", "external-id-lab"],
    );
    for (const item of WORK) {
      assert.ok(item.story.length >= 2, item.id);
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

describe("exams passed", () => {
  test("an exam passed is not a certification: no badge, a past month, a step still to come", () => {
    for (const exam of EXAMS_PASSED) {
      assert.ok(!CERTIFICATIONS.some((cert) => cert.title.includes(exam.exam) || cert.title === exam.certification), exam.exam);
      assert.match(exam.passed, /^\d{4}-(?:0[1-9]|1[0-2])$/u);
      assert.ok(Date.parse(`${exam.passed}-01T00:00:00Z`) <= Date.now(), "passed in the future");
      assert.ok(exam.pending.length > 0 && exam.issuer.length > 0);
    }
    assert.equal(
      examPassedSentence(EXAMS_PASSED[0]),
      "Passed the CISSP exam in November 2026 (ISC2 endorsement pending)",
    );
  });

  test("under the name: the four badges chosen, then the exam passed and the Microsoft certifications as earned", () => {
    assert.deepEqual(
      heroBadges().map((cert) => cert.title),
      ["Azure Solutions Architect Expert", "DevOps Engineer Expert", "Claude Certified Architect — Foundations", "Claude Certified Associate — Foundations"],
    );
    assert.equal(heroBadges().length, HERO_BADGES.length);
    for (const cert of heroBadges()) {
      assert.match(cert.image, /^\/badges\/[a-z-]+\.webp$/u, cert.title);
      assert.match(cert.url, /^https:\/\/www\.credly\.com\/badges\//u, cert.title);
    }
    // Counted as earned, never as current: most Microsoft certifications have lapsed.
    assert.deepEqual(headlineCredentials(), ["CISSP exam passed", "11 Microsoft certifications earned"]);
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

describe("what I work on (the home page)", () => {
  const deloitte = EXPERIENCE.find((group) => group.company === EMPLOYER)?.roles ?? [];

  test("periods read as years", () => {
    assert.equal(periodYears("Jun 2026 — Present"), "2026 – now");
    assert.equal(periodYears("Jan 2025 — Jun 2026"), "2025 – 2026");
    assert.equal(periodYears("Jan — Apr 2020"), "2020");
  });

  test("the current role is the one held now, under the hero's title", () => {
    assert.equal(CURRENT_ROLE, deloitte[0]);
    assert.equal(CURRENT_ROLE.status, "current");
    assert.equal(CURRENT_ROLE.title, JOB_TITLES[0]);
  });

  test("three parts, one per topic hub, each named as /about's focus area is", () => {
    assert.deepEqual(WORK_AREAS.map((area) => area.topic).sort(), [...TOPIC_IDS].sort());
    const focusTitles = FOCUS_AREAS.map((area) => area.title);
    for (const area of WORK_AREAS) {
      assert.ok(focusTitles.includes(area.focus), area.focus);
      assert.equal(area.title.toLowerCase(), area.focus.replace("&", "and").toLowerCase(), area.title);
      assert.ok(area.points.length >= 2 && area.points.length <= 3, area.title);
    }
    assert.equal(WORK_AREAS[0].points[0].text, MIGRATION.line);
  });

  test("every line shortens the highlights it cites: no figure, acronym or name they do not have", () => {
    for (const area of WORK_AREAS) {
      for (const point of area.points) {
        assert.ok(point.from.length > 0, point.text);
        assert.ok(point.text.length <= 130, point.text);
        const cited = point.from.map((index) => {
          assert.ok(CURRENT_ROLE.highlights[index], `${point.text}: highlight ${index}`);
          return CURRENT_ROLE.highlights[index];
        });
        const tokens = point.text.match(/\b(?:\d[\d,]*|[A-Z][A-Za-z0-9-]*)/gu) ?? [];
        for (const token of tokens) {
          const escaped = token.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
          assert.ok(
            cited.some((highlight) => new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, "u").test(highlight)),
            `"${token}" in "${point.text}" is not in highlights ${point.from.join(", ")}`,
          );
        }
      }
    }
  });

  test("the home lines leave out highlights 2, 9 and 10 and the second half of highlight 8", () => {
    for (const point of WORK_AREAS.flatMap((area) => area.points)) {
      assert.ok([2, 9, 10].every((index) => !point.from.includes(index)), point.text);
      assert.doesNotMatch(
        point.text,
        /accelerator|six-agent|30\/60\/90|machine-speed|connector secret|human-in-the-loop|architecture gaps|client communication|Teams and Outlook/iu,
      );
    }
  });

  test("the record before this role follows the dates, newest first", () => {
    const [previous] = deloitte.slice(1);
    assert.deepEqual(CAREER_BEFORE[0], { years: periodYears(previous.period), text: `${previous.title}, ${EMPLOYER}` });

    const masters = EDUCATION[0];
    assert.equal(CAREER_BEFORE[1].years, periodYears(masters.period));
    assert.ok(CAREER_BEFORE[1].text.startsWith(`${masters.degree}, UC Irvine`));
    const year = (period: string) => Number(period.match(/\d{4}/u)?.[0]);
    for (const company of ["UC Irvine", "ZS"]) {
      const role = EXPERIENCE.find((group) => group.company === company)?.roles[0];
      assert.ok(role && year(role.period) === 2024, company);
    }

    const india = deloitte.filter((role) => role.location.endsWith("India"));
    const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six"];
    const oldest = india[india.length - 1];
    assert.match(oldest.title, /Intern$/u);
    assert.deepEqual(CAREER_BEFORE[2], {
      years: `${year(oldest.period)} – ${periodYears(india[0].period).split(" – ").pop()}`,
      text: `${words[india.length]} roles at ${EMPLOYER} in India, from intern to ${india[0].title}`,
    });
    assert.equal(CAREER_BEFORE.length, 3);
    // No line draws one unbroken Deloitte run across the master's.
    for (const line of CAREER_BEFORE.filter((entry) => entry.text.includes(EMPLOYER))) {
      assert.doesNotMatch(line.years, /2024|now/u, line.text);
    }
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
