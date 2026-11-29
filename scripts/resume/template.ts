/**
 * The résumé as one print HTML document: US Letter, the site's light palette (white paper,
 * Prussian ink, one seal green) and Inter standing in for the site's system UI sans, as in the
 * social images (scripts/brand/outline-text.mjs): the system fonts' licences do not allow shipping
 * their outlines, and a PDF embeds them. scripts/build-resume.mjs prints it with Chromium.
 *
 * Every string is escaped; the fonts come in as data: URIs under private family names, so a
 * locally installed Inter can never stand in for a broken embed, and nothing is fetched.
 */
import type { Resume, ResumeCompany, ResumeRole } from "./content.ts";

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (text: string): string => text.replace(/[&<>"']/gu, (c) => ESCAPES[c]);

const link = (href: string, label: string): string => `<a href="${escape(href)}">${escape(label)}</a>`;

/*
 * Sizes in points. The tokens are the site's (globals.css): ink, ink-muted, rule, rule-strong and
 * seal; the bullet is its seal dot at 70%, mixed on white so the PDF needs no transparency.
 */
const STYLE = `
@page { size: letter; margin: 0.5in 0.6in; }
:root {
  --ink: #13233b;
  --ink-muted: #556270;
  --rule: #e3e8e5;
  --rule-strong: #c3ccc7;
  --seal: #0d6b58;
  --seal-dot: #56978a;
}
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body {
  margin: 0;
  color: var(--ink);
  background: #fff;
  font-family: "Resume Text", sans-serif;
  font-size: 9pt;
  line-height: 1.38;
  font-kerning: normal;
  /* Inter's contextual alternates reach the PDF's text layer as Private Use Area code points. */
  font-feature-settings: "kern" 1, "liga" 1, "calt" 0;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  orphans: 2;
  widows: 2;
}
a { color: inherit; text-decoration: none; }
h1, h2, h3, p, ul { margin: 0; }
.muted { color: var(--ink-muted); }
.seal { color: var(--seal); }
.strong { font-weight: 600; }

header h1 {
  font-family: "Resume Display", sans-serif;
  font-weight: 700;
  font-size: 23pt;
  line-height: 1;
  letter-spacing: -0.03em;
}
.headline { margin-top: 5pt; font-size: 10.5pt; line-height: 1.3; letter-spacing: -0.01em; }
.contact { margin-top: 5pt; display: flex; flex-wrap: wrap; column-gap: 12pt; color: var(--ink-muted); }
.contact a { color: var(--seal); }
.summary { margin-top: 9pt; max-width: 46em; font-size: 9.5pt; line-height: 1.45; }

section { margin-top: 12pt; }
h2 {
  font-family: "Resume Display", sans-serif;
  font-weight: 700;
  font-size: 10.5pt;
  letter-spacing: -0.01em;
  padding-bottom: 3pt;
  border-bottom: 0.75pt solid var(--rule-strong);
  break-after: avoid;
}

.head { display: flex; justify-content: space-between; align-items: baseline; gap: 12pt; break-after: avoid; }
.head .when { flex: none; color: var(--ink-muted); white-space: nowrap; }

.company { margin-top: 7pt; }
.company > .head h3 { font-family: "Resume Display", sans-serif; font-weight: 700; font-size: 9.75pt; letter-spacing: -0.005em; }
.role { margin-top: 4pt; }
.roles { margin-top: 1pt; padding: 0 0 1pt 9pt; border-left: 0.75pt solid var(--rule); }
.roles > .role:first-child { margin-top: 3pt; }
.role .desc { color: var(--ink-muted); break-after: avoid; }
ul.bullets { margin-top: 1.5pt; padding: 0; list-style: none; }
/* A grid, not position: relative: Chromium paints positioned boxes after the rest of the page, which
   would put the bullets' text out of reading order in the PDF. */
ul.bullets li { display: grid; grid-template-columns: 9pt minmax(0, 1fr); margin-top: 1pt; break-inside: avoid; }
ul.bullets li::before {
  content: "";
  width: 2.6pt;
  height: 2.6pt;
  margin: calc(0.78em - 1.3pt) 0 0 1pt;
  border-radius: 50%;
  background: var(--seal-dot);
}

.item { margin-top: 5pt; break-inside: avoid; }
.items-2 { display: grid; grid-template-columns: 1fr 1fr; column-gap: 18pt; }
.label { margin-top: 7pt; font-size: 8pt; font-weight: 600; color: var(--ink-muted); break-after: avoid; }
.label + .items-2 > .item:nth-child(-n + 2) { margin-top: 2pt; }
`;

/** A role's line: title, then (for a company with one role) the employer, then the place; the period on the right. */
function roleHead(role: ResumeRole, company?: string): string {
  const employer = company ? `<span class="muted"> · </span>${escape(company)}` : "";
  return (
    `<div class="head"><p><span class="strong">${escape(role.title)}</span>${employer}` +
    `<span class="muted"> · ${escape(role.location)}</span></p><p class="when">${escape(role.period)}</p></div>`
  );
}

function roleBody(role: ResumeRole): string {
  const bullets = role.highlights.length
    ? `<ul class="bullets">${role.highlights.map((item) => `<li>${escape(item)}</li>`).join("")}</ul>`
    : "";
  return `<p class="desc">${escape(role.description)}</p>${bullets}`;
}

/** A company: its roles under its name and period, or a single role with the company in its line. */
function company(group: ResumeCompany): string {
  if (group.roles.length === 1) {
    const [only] = group.roles;
    return `<div class="company"><div class="role">${roleHead(only, group.company)}${roleBody(only)}</div></div>`;
  }
  const roles = group.roles.map((item) => `<div class="role">${roleHead(item)}${roleBody(item)}</div>`).join("");
  return (
    `<div class="company"><div class="head"><h3>${escape(group.company)}</h3>` +
    `<p class="when">${escape(group.period)}</p></div><div class="roles">${roles}</div></div>`
  );
}

/** The whole document. `fontFaces`: the @font-face rules (data: URIs under the private family names). */
export function resumeHtml(resume: Resume, title: string, fontFaces: string): string {
  const contact = [escape(resume.location), ...resume.links.map((item) => link(item.href, item.label))]
    .map((item) => `<span>${item}</span>`)
    .join("");

  const work = resume.work
    .map((item) => {
      const extra = [
        `<span class="seal">${link(item.link.href, item.link.label)}</span>`,
        ...(item.status ? [`<span class="muted">${escape(item.status)}</span>`] : []),
        ...(item.source ? [`<span class="seal">${link(item.source.href, item.source.label)}</span>`] : []),
      ];
      return (
        `<div class="item"><p><span class="strong">${escape(item.name)}</span> · ${extra.join(" · ")}</p>` +
        `<p>${escape(item.tagline)}</p><p class="muted">${escape(item.stack)}</p></div>`
      );
    })
    .join("");

  // An exam passed (not a credential yet) first, then the current certifications, then the expired
  // ones, each group under its label (and each expired one marked).
  const exams = resume.examsPassed
    .map((exam) => `<div class="item"><p><span class="strong">${escape(exam.title)}</span></p><p class="muted">${escape(exam.issuer)} · ${escape(exam.when)}</p></div>`)
    .join("");
  const examGroup = exams ? `<p class="label">Exam passed</p><div class="items-2">${exams}</div>` : "";
  const certifications = examGroup + [
    { label: "Current", certs: resume.certifications.filter((cert) => !cert.expired) },
    { label: "Expired", certs: resume.certifications.filter((cert) => cert.expired) },
  ]
    .filter((group) => group.certs.length > 0)
    .map((group) => {
      const items = group.certs.map((cert) => {
        const when = cert.expired ? `${cert.earned}, ${cert.expired.toLowerCase()}` : String(cert.earned);
        return (
          `<div class="item"><p><a class="strong" href="${escape(cert.href)}">${escape(cert.title)}</a></p>` +
          `<p class="muted">${escape(cert.issuer)} · ${escape(when)}</p></div>`
        );
      });
      return `<p class="label">${group.label}</p><div class="items-2">${items.join("")}</div>`;
    })
    .join("");

  const education = resume.education
    .map((item) => {
      const gpa = item.gpa ? `, GPA ${escape(item.gpa)}` : "";
      const courses = item.courses ? `<p class="muted">Coursework: ${escape(item.courses)}</p>` : "";
      return (
        `<div class="item"><div class="head"><p><span class="strong">${escape(item.institution)}</span>` +
        `<span class="muted"> · ${escape(item.location)}</span></p><p class="when">${escape(item.period)}</p></div>` +
        `<p>${escape(item.degree)}${gpa}</p>${courses}</div>`
      );
    })
    .join("");

  const publications = resume.publications
    .map((paper) => {
      const heading = paper.href ? link(paper.href, paper.title) : escape(paper.title);
      return `<div class="item"><p class="strong">${heading}</p><p class="muted">${escape(paper.venue)} · ${escape(paper.status)}</p></div>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<title>${escape(title)}</title>
<style>${fontFaces}${STYLE}</style>
</head>
<body>
<header>
<h1>${escape(resume.name)}</h1>
<p class="headline">${escape(resume.headline)}</p>
<p class="contact">${contact}</p>
<p class="summary">${escape(resume.summary)}</p>
</header>
<section aria-labelledby="experience"><h2 id="experience">Experience</h2>${resume.experience.map(company).join("")}</section>
<section aria-labelledby="work"><h2 id="work">Selected work</h2>${work}</section>
<section aria-labelledby="certifications"><h2 id="certifications">Certifications</h2>${certifications}</section>
<section aria-labelledby="education"><h2 id="education">Education</h2>${education}</section>
<section aria-labelledby="publications"><h2 id="publications">Publications</h2>${publications}</section>
</body>
</html>
`;
}
