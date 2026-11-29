/**
 * What the résumé says, worked out on a given day from the site's own facts: src/lib/profile.ts,
 * and the three apps in src/lib/work.ts. Nothing else is a source. scripts/build-resume.mjs renders
 * it (scripts/resume/template.ts) into public/resume.pdf; test/resume.test.ts reads the PDF back and
 * checks it against the same facts.
 *
 * The day matters twice, as it does on /about: whether a certification is current (isActive) and
 * the whole years since the career began. The PDF records the day it was made (its CreationDate),
 * so the test can work the facts out for that same day.
 *
 * Runs in Node directly (node:test and the build script), so imports carry explicit extensions.
 */
import {
  CAREER_START,
  CERTIFICATIONS,
  EDUCATION,
  EMAIL,
  EMPLOYER,
  EXAMS_PASSED,
  EXPERIENCE,
  FOCUS_AREAS,
  JOB_TITLES,
  LOCATION,
  MIGRATION,
  PAPERS,
  PERSON_NAME,
  SITE_URL,
  examMonth,
  isActive,
  socialProfile,
  yearsSince,
} from "../../src/lib/profile.ts";
import type { Certification, Role } from "../../src/lib/profile.ts";
import { WORK, displayHost } from "../../src/lib/work.ts";

/** The PDF's title. */
export const RESUME_TITLE = `${PERSON_NAME} — Résumé`;

/**
 * How many of a role's highlights fit on two pages, in profile.ts order: the current role's first
 * five (the ones /about shows open). Every earlier role keeps its one-line description; all the
 * highlights are on /about.
 */
const HIGHLIGHTS = { current: 5, earlier: 0 } as const;

export interface ResumeLink {
  label: string;
  href: string;
}

export interface ResumeRole {
  title: string;
  period: string;
  location: string;
  description: string;
  highlights: string[];
}

export interface ResumeCompany {
  company: string;
  /** The company's whole period: shown when it holds more than one role. */
  period: string;
  roles: ResumeRole[];
}

export interface ResumeWork {
  name: string;
  link: ResumeLink;
  status?: string;
  tagline: string;
  stack: string;
  source?: ResumeLink;
}

export interface ResumeCertification {
  title: string;
  /** Who issued it: the program's owner ("Anthropic" for the Claude certifications). */
  issuer: string;
  earned: number;
  /** "Expired in 2024", as /about labels a certification that lapsed; unset for a current one. */
  expired?: string;
  href: string;
}

/** An exam passed whose certification is not granted yet: "CISSP exam passed", never the credential. */
export interface ResumeExam {
  title: string;
  issuer: string;
  /** "November 2026, endorsement pending". */
  when: string;
}

export interface ResumeEducation {
  institution: string;
  degree: string;
  period: string;
  location: string;
  gpa?: string;
  courses?: string;
}

export interface ResumePaper {
  title: string;
  venue: string;
  status: string;
  href?: string;
}

export interface Resume {
  name: string;
  headline: string;
  /** City and state only. */
  location: string;
  /** The site, LinkedIn, GitHub and the public email. */
  links: ResumeLink[];
  summary: string;
  experience: ResumeCompany[];
  work: ResumeWork[];
  /** Exams passed whose certification is still to be granted (listed before the certifications). */
  examsPassed: ResumeExam[];
  /** The current certifications first (newest first), then the expired ones (as profile.ts orders them). */
  certifications: ResumeCertification[];
  education: ResumeEducation[];
  publications: ResumePaper[];
}

/** "Expired in 2024" for a certification that lapsed by `on`, as /about labels it. */
export function expiredLabel(cert: Certification, on: Date): string | undefined {
  return isActive(cert, on) || !cert.expires ? undefined : `Expired in ${cert.expires.slice(0, 4)}`;
}

/** An address as people read it: https://www.linkedin.com/in/jatin39/ -> linkedin.com/in/jatin39. */
export function bareUrl(url: string): string {
  return url.replace(/^https?:\/\/(?:www\.)?/u, "").replace(/\/+$/u, "");
}

/** "source on GitHub" for a repository there, else the address. */
function sourceLabel(url: string): string {
  return new URL(url).host === "github.com" ? "source on GitHub" : bareUrl(url);
}

/** The words that stay capitalised inside a sentence (FOCUS_AREAS short forms start with them). */
const PROPER = /^(?:[A-Z0-9]{2,}|Microsoft|Azure|Entra|Okta|MITRE|OWASP)\b/u;

/** A short form ("Cloud security architecture") as it reads inside a sentence. */
function inSentence(text: string): string {
  return PROPER.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

/** "a, b, c, and d" */
function series(items: readonly string[]): string {
  return items.length < 3 ? items.join(" and ") : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function role(item: Role): ResumeRole {
  const keep = item.status === "current" ? HIGHLIGHTS.current : HIGHLIGHTS.earlier;
  return {
    title: item.title,
    period: item.period,
    location: item.location,
    description: item.description,
    highlights: item.highlights.slice(0, keep),
  };
}

/** The issuer of each certification program, where the program is not named after it. */
const ISSUERS: Readonly<Record<string, string>> = { Claude: "Anthropic" };

/** The résumé's content on `on` (the day it is made). */
export function resumeContent(on: Date): Resume {
  const linkedin = socialProfile("linkedin");
  const github = socialProfile("github");
  const current = CERTIFICATIONS.filter((cert) => isActive(cert, on));
  const expired = CERTIFICATIONS.filter((cert) => !isActive(cert, on));
  const certification = (cert: Certification): ResumeCertification => ({
    title: cert.title,
    issuer: ISSUERS[cert.program] ?? cert.program,
    earned: cert.earned,
    ...(expiredLabel(cert, on) ? { expired: expiredLabel(cert, on) } : {}),
    href: cert.url,
  });

  return {
    name: PERSON_NAME,
    headline: `${JOB_TITLES.join(" and ")} at ${EMPLOYER}`,
    location: `${LOCATION.locality}, ${LOCATION.region}`,
    links: [
      { label: bareUrl(SITE_URL), href: SITE_URL },
      { label: bareUrl(linkedin.href), href: linkedin.href },
      { label: bareUrl(github.href), href: github.href },
      { label: EMAIL, href: `mailto:${EMAIL}` },
    ],
    summary:
      `${yearsSince(CAREER_START, on)}+ years of experience in ` +
      `${series(FOCUS_AREAS.map((area) => inSentence(area.short)))}. ${MIGRATION.line}.`,
    experience: EXPERIENCE.map((group) => ({
      company: group.company,
      period: group.overallPeriod,
      roles: group.roles.map(role),
    })),
    work: WORK.map((item) => ({
      name: item.name,
      link: { label: displayHost(item.url), href: item.url },
      ...(item.status ? { status: item.status } : {}),
      tagline: item.tagline,
      stack: item.stack.join(", "),
      ...(item.source ? { source: { label: sourceLabel(item.source), href: item.source } } : {}),
    })),
    examsPassed: EXAMS_PASSED.map((exam) => ({
      title: `${exam.exam} exam passed`,
      issuer: exam.issuer,
      when: `${examMonth(exam)}, ${exam.pending}`,
    })),
    // Array sort is stable: certifications earned the same year keep profile.ts order.
    certifications: [...[...current].sort((a, b) => b.earned - a.earned), ...expired].map(certification),
    education: EDUCATION.map((item) => ({
      institution: item.institution,
      degree: item.degree,
      period: item.period,
      location: item.location,
      ...(item.gpa ? { gpa: item.gpa } : {}),
      ...(item.courses?.length ? { courses: item.courses.join(", ") } : {}),
    })),
    publications: PAPERS.map((paper) => ({
      title: paper.title,
      venue: paper.venue,
      status: paper.status,
      ...(paper.url ? { href: paper.url } : {}),
    })),
  };
}
