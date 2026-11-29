import type { Metadata } from "next";
import Link from "next/link";
import { ExternalMark } from "@/components/ExternalMark";
import { PageTransition } from "@/components/PageTransition";
import { pageMetadata } from "@/lib/seo";
import {
  CERTIFICATION_COUNTS,
  EXAMS_PASSED,
  examMonth,
  EMAIL,
  EMPLOYER,
  JOB_TITLES,
  LOCATION,
  RESUME_PATH,
  SOCIAL_PROFILES,
} from "@/lib/profile";

const DESCRIPTION =
  "Contact Jatin Madan about enterprise AI security, Microsoft Entra identity, roles or speaking: email, LinkedIn and GitHub.";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: "Contact Jatin Madan: AI security and Entra identity",
  description: DESCRIPTION,
  path: "/contact",
});

const facts = [
  `Based in ${LOCATION.label}`,
  `${JOB_TITLES[0]} at ${EMPLOYER}`,
  ...EXAMS_PASSED.map((exam) => `${exam.exam} exam passed in ${examMonth(exam)} (${exam.issuer} ${exam.pending})`),
  `${CERTIFICATION_COUNTS.microsoft} Microsoft certifications earned (${CERTIFICATION_COUNTS.activeMicrosoft} current), ${CERTIFICATION_COUNTS.activeClaude} Claude certifications`,
  "Open to speaking engagements",
];

export default function ContactPage() {
  return (
    <PageTransition>
    <div className="page-container pb-24 pt-12 sm:pt-16 lg:pt-20">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div>
          <h1 className="t-h1">Contact</h1>
          <p className="t-lede mt-6 max-w-[34ch] text-ink-muted">
            Working on AI security, identity modernization or Azure platform engineering? Let&apos;s talk.
          </p>
          <p className="mt-5 measure text-ink-muted">
            Email is best for professional inquiries and speaking engagements.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${EMAIL}`}
              className="btn btn-primary"
              data-track="cta"
              data-track-location="contact-page"
              data-track-action="email"
            >
              Send an email
            </a>
            <a
              href={RESUME_PATH}
              target="_blank"
              rel="noopener"
              className="btn btn-secondary"
              data-track="cta"
              data-track-location="contact-page"
              data-track-action="resume"
            >
              Résumé (PDF)
              <ExternalMark />
            </a>
          </div>
          <p className="t-meta mt-4">
            Or write to{" "}
            <a href={`mailto:${EMAIL}`} className="link text-ink">
              {EMAIL}
            </a>
          </p>

          <section aria-labelledby="contact-elsewhere" className="mt-14">
            <h2 id="contact-elsewhere" className="t-h3">
              Elsewhere
            </h2>
            <ul className="ruled-list mt-4 border-y border-rule">
              {SOCIAL_PROFILES.map((profile) => (
                <li key={profile.id}>
                  <a
                    href={profile.href}
                    target="_blank"
                    rel="me noopener noreferrer"
                    className="group flex min-h-16 flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
                    data-track="social"
                    data-track-platform={profile.id}
                    data-track-location="contact-page"
                  >
                    <span className="t-ui inline-flex items-center font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-seal">
                      {profile.label}
                      <ExternalMark />
                    </span>
                    <span className="t-meta">{profile.description}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside aria-labelledby="contact-facts" className="lg:pt-3">
          <div className="surface p-6 sm:p-8">
            <h2 id="contact-facts" className="t-h3">
              Quick facts
            </h2>
            <ul className="bullets t-small mt-4">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
            <p className="t-small mt-6 border-t border-rule pt-5 text-ink-muted">
              Before you write: my{" "}
              <Link href="/work" className="link text-ink">
                projects
              </Link>{" "}
              show what I build, my{" "}
              <Link href="/blog" className="link text-ink">
                articles
              </Link>{" "}
              cover AI security and identity, and the{" "}
              <Link href="/about" className="link text-ink">
                about page
              </Link>{" "}
              has the full background.
            </p>
          </div>
        </aside>
      </div>
    </div>
    </PageTransition>
  );
}
