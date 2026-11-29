/**
 * The résumé, public/resume.pdf (scripts/build-resume.mjs builds it; commit it with the facts it
 * comes from): one or two US Letter pages with the title and author set and nothing else from the
 * printer, only the Inter subsets embedded, no phone number, none of the stale claims the old résumé
 * made, and a text layer that says what src/lib/profile.ts and src/lib/work.ts say on the day the
 * PDF was made (its CreationDate), so a fact that changes without a rebuild fails here.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { EMAIL, EXAMS_PASSED, EXPERIENCE, PERSON_NAME } from "../src/lib/profile.ts";
import { RESUME_TITLE, resumeContent } from "../scripts/resume/content.ts";
import { PdfDocument, pageFonts, pageLinks, pageTexts } from "../scripts/resume/pdf.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "public", "resume.pdf");
const REBUILD = "rebuild it with `npm run build:resume` and commit public/resume.pdf";

const bytes = fs.existsSync(file) ? fs.readFileSync(file) : undefined;
const doc = bytes ? new PdfDocument(bytes) : undefined;
const pages = doc ? pageTexts(doc) : [];
const text = pages.join("\n");
/** Without whitespace: a line may break wherever a phrase has a space, a hyphen or a slash. */
const compact = (value: string): string => value.replace(/\s+/gu, "");

/** Runs of digits and phone punctuation that hold 10 to 15 digits: a phone number in any usual form. */
function phoneNumbers(value: string): string[] {
  return (value.match(/\+?\(?\d[\d\s().-]{6,}\d/gu) ?? []).filter((run) => {
    const digits = run.replace(/\D/gu, "").length;
    return digits >= 10 && digits <= 15;
  });
}

describe("résumé PDF (public/resume.pdf)", () => {
  test("exists", () => {
    assert.ok(doc, `${path.relative(root, file)} is missing: ${REBUILD}`);
  });

  test("is one or two US Letter pages", { skip: !doc }, () => {
    assert.ok(pages.length >= 1 && pages.length <= 2, `${pages.length} pages`);
    for (const box of doc!.mediaBoxes()) assert.deepEqual(box, [0, 0, 612, 792]);
  });

  test("carries its title, its author and the day it was made, and nothing from the printer", { skip: !doc }, () => {
    const info = doc!.info();
    assert.deepEqual(Object.keys(info).sort(), ["Author", "CreationDate", "Title"]);
    assert.equal(info.Title, "Jatin Madan — Résumé");
    assert.equal(info.Title, RESUME_TITLE);
    assert.equal(info.Author, PERSON_NAME);
    assert.match(info.CreationDate, /^D:\d{8}000000Z$/u);
    for (const needle of ["/Producer", "/Creator", "/ModDate", "Skia/PDF", "Chrome"]) {
      assert.ok(!bytes!.includes(needle), needle);
    }
  });

  test("embeds only the Inter subsets, as real text", { skip: !doc }, () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "scripts", "resume", "fonts", "manifest.json"), "utf8")) as {
      faces: { postscript_name: string }[];
    };
    const allowed = new Set(manifest.faces.map((face) => face.postscript_name));
    const fonts = pageFonts(doc!);
    assert.ok(fonts.length > 0);
    for (const font of fonts) {
      assert.ok(allowed.has(font.baseFont.replace(/^[A-Z]{6}\+/u, "")), font.baseFont);
      assert.equal(`${font.subtype}/${font.descendant}`, "Type0/CIDFontType2", font.baseFont);
    }
    assert.doesNotMatch(text, /[\uE000-\uF8FF\uFFFD]/u, "unreadable glyphs in the text layer");
  });

  test("contains the name and no phone number", { skip: !doc }, () => {
    assert.ok(text.includes(PERSON_NAME));
    assert.deepEqual(phoneNumbers(text), []);
    assert.ok(!pageLinks(doc!).some((link) => /^(?:tel|sms):/iu.test(link)), "a tel: or sms: link");
    // The check finds what it looks for, and not the figures and dates a résumé holds.
    assert.deepEqual(phoneNumbers("Call +1 (206) 555-0100, 206.555.0100 or 98765\n43210; not ~2,000, 2021 or Jun 2023 — Sep 2023"), [
      "+1 (206) 555-0100",
      "206.555.0100",
      "98765\n43210",
    ]);
  });

  test("makes none of the old résumé's stale claims", { skip: !doc }, () => {
    assert.ok(!compact(text).includes(compact("Cloud Security Senior Consultant (Current)")));
    // The Advisory Solution Advisor role ended in Sep 2023 (profile.ts): no "Present" beside it.
    const advisor = EXPERIENCE.flatMap((group) => group.roles).find((role) => role.title === "Advisory Solution Advisor");
    assert.ok(advisor, "profile.ts lists the Advisory Solution Advisor role");
    assert.equal(advisor.period, "Jun 2023 — Sep 2023");
    const lines = text.split("\n");
    const at = lines.flatMap((line, index) => (line.includes("Advisory Solution Advisor") ? [index] : []));
    assert.equal(at.length, 1, "Advisory Solution Advisor appears once");
    assert.ok(lines[at[0]].endsWith(advisor.period), lines[at[0]]);
    for (const line of lines.slice(Math.max(0, at[0] - 1), at[0] + 2)) assert.doesNotMatch(line, /Present/u, line);
  });

  test("states a passed exam as an exam passed, never as the credential", { skip: !doc }, () => {
    for (const exam of EXAMS_PASSED) {
      const mentions = compact(text).split(exam.exam).slice(1);
      assert.ok(mentions.length > 0, `the PDF mentions the ${exam.exam} exam`);
      for (const after of mentions) assert.match(after, /^exampassed/u, `${exam.exam} without "exam passed"`);
    }
  });

  test("names each certification's issuer: Anthropic for the Claude ones", { skip: !doc }, () => {
    const claude = resumeContent(new Date()).certifications.filter((cert) => cert.title.startsWith("Claude Certified"));
    assert.ok(claude.length > 0, "profile.ts lists the Claude certifications");
    assert.ok(claude.every((cert) => cert.issuer === "Anthropic"), JSON.stringify(claude));
    assert.ok(compact(text).includes(compact("Anthropic · 2026")), "the PDF names Anthropic as the issuer");
    assert.ok(!compact(text).includes(compact("Claude · 2026")), "the PDF names the program instead of the issuer");
  });

  test("says what profile.ts and work.ts say on the day it was made, in order", { skip: !doc }, () => {
    const day = /^D:(\d{4})(\d{2})(\d{2})/u.exec(doc!.info().CreationDate ?? "");
    assert.ok(day, "no CreationDate");
    const resume = resumeContent(new Date(`${day[1]}-${day[2]}-${day[3]}T00:00:00Z`));
    const all = compact(text);
    const missing: string[] = [];
    /** Finds each value after the one before it, starting at `from`; records what it cannot find. */
    const walk = (from: string, values: string[]): void => {
      let cursor = all.indexOf(compact(from));
      if (cursor < 0) {
        missing.push(from);
        return;
      }
      for (const value of values) {
        const at = all.indexOf(compact(value), cursor);
        if (at < 0) missing.push(value);
        else cursor = at + compact(value).length;
      }
    };

    walk(resume.name, [resume.headline, resume.location, ...resume.links.map((link) => link.label), resume.summary]);
    walk(
      "Experience",
      resume.experience.flatMap((group) =>
        group.roles.length === 1
          ? group.roles.flatMap((role) => [role.title, group.company, role.location, role.period, role.description, ...role.highlights])
          : [
              group.company,
              group.period,
              ...group.roles.flatMap((role) => [role.title, role.location, role.period, role.description, ...role.highlights]),
            ]
      )
    );
    walk(
      "Selected work",
      resume.work.flatMap((item) => [item.name, item.link.label, ...(item.status ? [item.status] : []), item.tagline, item.stack])
    );
    // The current certifications first, then the expired ones, each marked with the year it lapsed.
    const current = resume.certifications.filter((cert) => !cert.expired);
    const expired = resume.certifications.filter((cert) => cert.expired);
    // An exam passed (never the credential) first, then the certifications.
    walk("Certifications", [
      ...(resume.examsPassed.length > 0 ? ["Exam passed"] : []),
      ...resume.examsPassed.flatMap((exam) => [exam.title, exam.issuer, exam.when]),
      ...(current.length > 0 ? ["Current"] : []),
      ...current.flatMap((cert) => [cert.title, cert.issuer, String(cert.earned)]),
      ...(expired.length > 0 ? ["Expired"] : []),
      ...expired.flatMap((cert) => [cert.title, cert.issuer, `${cert.earned}, ${cert.expired?.toLowerCase()}`]),
    ]);
    walk(
      "Education",
      resume.education.flatMap((item) => [
        item.institution,
        item.location,
        item.period,
        item.degree,
        ...(item.gpa ? [item.gpa] : []),
        ...(item.courses ? [item.courses] : []),
      ])
    );
    walk("Publications", resume.publications.flatMap((paper) => [paper.title, paper.venue, paper.status]));
    assert.deepEqual(missing, [], REBUILD);

    const currentBlock = all.slice(all.indexOf("Certifications"), expired.length > 0 ? all.indexOf("Expired") : all.indexOf("Education"));
    assert.ok(!currentBlock.includes("expiredin"), "a current certification marked expired");
    assert.equal((text.match(/expired in \d{4}/gu) ?? []).length, expired.length);
  });

  test("links the site, LinkedIn, GitHub and the public email", { skip: !doc }, () => {
    const links = pageLinks(doc!);
    for (const target of ["https://jatinmadan.com/", "https://www.linkedin.com/in/jatin39/", "https://github.com/stark3998", `mailto:${EMAIL}`]) {
      assert.ok(links.includes(target), target);
    }
    assert.ok(links.every((link) => /^(?:https:\/\/|mailto:)/u.test(link)), links.join(" "));
  });
});
