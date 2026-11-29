import Link from "next/link";
import { CertificationBadges } from "./Credentials";
import { SectionHead } from "./SectionHead";
import { CERTIFICATIONS, CERTIFICATION_COUNTS, EXAMS_PASSED, PAPERS, examPassedSentence, isActive } from "@/lib/profile";

/**
 * The credentials on the home page, compact: the current certifications' badges and the papers in
 * one line. The day job is "What I work on", near the top; /about has every certification, the
 * papers' titles and abstracts, and the full record.
 */
export default function HomeCredentials() {
  const expiredExpert = CERTIFICATIONS.find((cert) => cert.level === "Expert" && !isActive(cert));

  return (
    <section id="credentials" aria-labelledby="credentials-title" data-track-section="Credentials" className="page-container section">
      <SectionHead
        id="credentials-title"
        title="Credentials"
        aside={
          <Link href="/about" className="link-seal" data-track="cta" data-track-location="credentials" data-track-action="about">
            More about me
          </Link>
        }
      />
      <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div id="certifications" className="lg:col-span-7">
          <h3 className="t-h3">Certifications</h3>
          <p className="t-small mt-2 text-ink-muted">
            {EXAMS_PASSED.map((exam) => `${examPassedSentence(exam)}. `)}
            {CERTIFICATION_COUNTS.active} current certifications ({CERTIFICATION_COUNTS.activeMicrosoft} Microsoft,{" "}
            {CERTIFICATION_COUNTS.activeClaude} Claude), each verifiable on Credly.
            {CERTIFICATION_COUNTS.expiredMicrosoft > 0 ? (
              <>
                {" "}
                {CERTIFICATION_COUNTS.expiredMicrosoft} more Microsoft certifications I earned
                {expiredExpert ? `, including ${expiredExpert.title},` : ""} have expired:{" "}
                <Link href="/about#certifications" className="link text-ink">
                  see them all
                </Link>
                .
              </>
            ) : null}
          </p>
          <div className="mt-5">
            <CertificationBadges />
          </div>
        </div>
        <div id="publications" className="lg:col-span-5">
          <h3 className="t-h3">Publications</h3>
          <p className="t-small mt-2 text-ink-muted">
            {PAPERS.length} papers and book chapters with Springer, IEEE and CRC Press.
          </p>
          <p className="mt-3 t-ui">
            <Link href="/about#publications" className="link-seal">
              Titles and abstracts
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
