import type { Metadata } from "next";
import Link from "next/link";
import { CommunityDirectory } from "@/components/CommunityList";
import { CertificationList } from "@/components/Credentials";
import Education from "@/components/Education";
import Experience from "@/components/Experience";
import { ExternalMark } from "@/components/ExternalMark";
import { FollowLinks } from "@/components/FollowLinks";
import { JsonLd } from "@/components/JsonLd";
import { Monogram } from "@/components/Monogram";
import { PageTransition } from "@/components/PageTransition";
import { PublicationList } from "@/components/Publications";
import { COMMUNITY } from "@/lib/community";
import {
  CERTIFICATIONS,
  CERTIFICATION_COUNTS,
  EDUCATION,
  EXAMS_PASSED,
  EMAIL,
  EMPLOYER,
  FOCUS_AREAS,
  JOB_TITLES,
  LOCATION,
  PAPERS,
  PERSON_NAME,
  RESUME_PATH,
  SPEAKING,
  TOOLS,
  YEARS_EXPERIENCE,
  CAREER_START_LABEL,
  examMonth,
  isActive,
  socialProfile,
} from "@/lib/profile";
import { pageMetadata } from "@/lib/seo";
import { getProfilePageSchema } from "@/lib/structuredData";

const TITLE = `About ${PERSON_NAME}`;
const DESCRIPTION = `${PERSON_NAME}, ${JOB_TITLES.join(" and ")} at ${EMPLOYER} in ${LOCATION.locality}: experience, certifications, publications, speaking and contact.`;

export const metadata: Metadata = pageMetadata({
  absoluteTitle: `${TITLE}: AI security and Entra architect`,
  description: DESCRIPTION,
  path: "/about",
});

const SECTIONS = [
  { id: "focus", label: "What I work on" },
  { id: "experience", label: "Experience" },
  { id: "certifications", label: "Certifications" },
  { id: "publications", label: "Publications" },
  { id: "speaking", label: "Speaking" },
  { id: "education", label: "Education" },
  { id: "tools", label: "Tools and platforms" },
  { id: "community", label: "Learn from the community" },
  { id: "contact", label: "Contact" },
] as const;

function Part({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-rule pt-10 sm:pt-12">
      <h2 id={`${id}-title`} className="t-h2">
        {title}
      </h2>
      {intro ? <p className="mt-3 max-w-2xl text-ink-muted">{intro}</p> : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  const linkedin = socialProfile("linkedin");
  const masters = EDUCATION[0];
  const expiredMicrosoft = CERTIFICATIONS.filter((cert) => cert.program === "Microsoft" && !isActive(cert));
  const facts = [
    { label: "Role", value: JOB_TITLES.join(", ") },
    { label: "Employer", value: EMPLOYER },
    { label: "Based in", value: LOCATION.label },
    { label: "Experience", value: `${YEARS_EXPERIENCE} years, at ${EMPLOYER} since ${CAREER_START_LABEL}` },
    {
      label: "Certifications",
      value:
        EXAMS_PASSED.map((exam) => `${exam.exam} exam passed (${exam.issuer} ${exam.pending}); `).join("") +
        `${CERTIFICATION_COUNTS.active} current: ${CERTIFICATION_COUNTS.activeMicrosoft} Microsoft, ${CERTIFICATION_COUNTS.activeClaude} Claude` +
        (CERTIFICATION_COUNTS.expiredMicrosoft > 0
          ? `; ${CERTIFICATION_COUNTS.expiredMicrosoft} more Microsoft earned, now expired`
          : ""),
    },
    { label: "Education", value: `${masters.degree}, ${masters.institution}` },
  ];

  return (
    <PageTransition>
      <JsonLd data={getProfilePageSchema({ name: TITLE, description: DESCRIPTION })} />
      <div className="page-container pb-24 pt-12 sm:pt-16 lg:pt-20">
        <header className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-5">
              <Monogram />
              <h1 className="t-h1">{TITLE}</h1>
            </div>
            <div className="mt-6 grid gap-4 text-[1.125rem] leading-[1.65]">
              <p className="measure">
                I am an {JOB_TITLES[0]} and {JOB_TITLES[1]} at {EMPLOYER}, based in {LOCATION.label}. I lead enterprise AI
                security governance and Microsoft Entra identity modernization.
              </p>
              <p className="measure text-ink-muted">
                My work spans agentic threat detection, AI security and governance frameworks aligned to the OWASP Top
                10 for Agentic Applications and MITRE ATLAS, Okta-to-Entra migration accelerators, and hybrid identity
                architecture for complex Azure estates.
              </p>
              <p className="measure text-ink-muted">
                I have earned {CERTIFICATION_COUNTS.microsoft} Microsoft certifications
                {expiredMicrosoft.length > 0
                  ? ` (${expiredMicrosoft.length} of them, including ${expiredMicrosoft[0].title}, have since expired)`
                  : ""}{" "}
                and hold {CERTIFICATION_COUNTS.claude} Claude certifications
                {EXAMS_PASSED.map(
                  (exam) => `, and in ${examMonth(exam)} I passed the ${exam.exam} exam (${exam.issuer} ${exam.pending})`,
                )}
                . I have a {masters.degree} from the{" "}
                {masters.institution}, and {PAPERS.length} papers and book chapters with Springer, IEEE and CRC Press.
                On this site I publish articles on Microsoft AI, security and Entra identity, including what ships at{" "}
                <Link href="/ignite-2026" className="link text-ink">
                  Microsoft Ignite
                </Link>
                , drafted with Blog Writer, the AI pipeline I built. The{" "}
                <Link href="/editorial" className="link text-ink">
                  editorial standards
                </Link>{" "}
                say how they are made and checked.
              </p>
            </div>
            <FollowLinks location="about" className="mt-8" />
          </div>

          <aside aria-labelledby="facts-title" className="lg:col-span-4 lg:pt-2">
            <div className="surface p-6">
              <h2 id="facts-title" className="t-h4">
                At a glance
              </h2>
              <dl className="mt-4 grid gap-3.5">
                {facts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="t-label">{fact.label}</dt>
                    <dd className="t-small mt-0.5 text-ink">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <a
                href={RESUME_PATH}
                target="_blank"
                rel="noopener"
                className="btn btn-secondary btn-sm mt-6"
                data-track="cta"
                data-track-location="about"
                data-track-action="resume"
              >
                Résumé (PDF)
                <ExternalMark />
              </a>
            </div>
          </aside>
        </header>

        <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:gap-14">
          <nav aria-labelledby="about-nav-title" className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-[calc(var(--header-h)_+_2rem)]">
              <h2 id="about-nav-title" className="t-label">
                On this page
              </h2>
              <ol className="mt-3 grid gap-0.5 border-l border-rule">
                {SECTIONS.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="-ml-px block border-l-2 border-transparent py-1.5 pl-3 text-sm text-ink-muted transition-colors hover:border-rule-strong hover:text-ink"
                    >
                      {section.label}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          <div className="grid gap-16 lg:col-span-9">
            <Part id="focus" title="What I work on">
              <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
                {FOCUS_AREAS.map((area) => (
                  <div key={area.title}>
                    <h3 className="t-h4 text-[1.125rem]">{area.title}</h3>
                    <p className="t-small mt-2 text-ink-muted">{area.description}</p>
                  </div>
                ))}
              </div>
            </Part>

            <Part
              id="experience"
              title="Experience"
              intro={`Six roles at Deloitte since ${CAREER_START_LABEL}, plus a master's and fellowship at UC Irvine, and internships at ZS, IIT Bombay and two earlier employers.`}
            >
              <Experience />
            </Part>

            <Part
              id="certifications"
              title="Certifications"
              intro={`${CERTIFICATION_COUNTS.microsoft} Microsoft certifications earned across architecture, security, development and data${CERTIFICATION_COUNTS.expiredMicrosoft > 0 ? ` (${CERTIFICATION_COUNTS.expiredMicrosoft} of them now expired)` : ""}, and ${CERTIFICATION_COUNTS.claude} Claude certifications. Each one links to its Credly badge, where its dates can be checked.${EXAMS_PASSED.map((exam) => ` I passed the ${exam.exam} exam in ${examMonth(exam)}; it joins this list, with its badge, once ${exam.issuer} grants the certification.`).join("")}`}
            >
              <CertificationList />
            </Part>

            <Part id="publications" title="Publications" intro="Papers and book chapters with Springer, IEEE and CRC Press.">
              <PublicationList abstracts />
            </Part>

            <Part id="speaking" title="Speaking">
              <p className="measure">
                {SPEAKING}: write to{" "}
                <a href={`mailto:${EMAIL}`} className="link font-semibold">
                  {EMAIL}
                </a>
                .
              </p>
            </Part>

            <Part id="education" title="Education">
              <Education />
            </Part>

            <Part id="tools" title="Tools and platforms">
              <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {TOOLS.map((category) => (
                  <div key={category.name}>
                    <dt className="t-h4">{category.name}</dt>
                    <dd className="t-small mt-1.5 text-ink-muted">{category.items.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </Part>

            <Part
              id="community"
              title="Learn from the community"
              intro={`The ${COMMUNITY.length} newsletters, tools, blogs and write-ups I learn from in the Microsoft identity, security and AI space, credited to the people who make them. The topic pages pick a few of them each.`}
            >
              <CommunityDirectory />
            </Part>

            <Part id="contact" title="Contact">
              <p className="measure">
                Email is the best way to reach me about roles or speaking:{" "}
                <a href={`mailto:${EMAIL}`} className="link font-semibold">
                  {EMAIL}
                </a>
                . For updates, follow me on{" "}
                <a
                  href={linkedin.href}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="link inline-flex items-center font-semibold"
                >
                  LinkedIn
                  <ExternalMark />
                </a>{" "}
                or subscribe to the{" "}
                <a href="/blog/rss.xml" className="link font-semibold">
                  RSS feed
                </a>
                .
              </p>
              <p className="mt-6">
                <Link href="/contact" className="btn btn-secondary">
                  All contact options
                </Link>
              </p>
            </Part>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
