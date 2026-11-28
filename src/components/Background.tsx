import Link from "next/link";
import { CertificationBadges } from "./Credentials";
import { ExperienceSummary } from "./ExperienceSummary";
import { ExternalMark } from "./ExternalMark";
import { PublicationList } from "./Publications";
import { SectionHead } from "./SectionHead";
import { CERTIFICATIONS, CERTIFICATION_COUNTS, EXPERIENCE, isActive, socialProfile } from "@/lib/profile";

/**
 * The record on the home page, compact: experience, certifications, publications and talks. The
 * full version (highlights, abstracts, education, tools) is /about.
 */
export default function Background() {
  const youtube = socialProfile("youtube");
  const deloitte = EXPERIENCE.find((group) => group.company === "Deloitte");
  const expiredExpert = CERTIFICATIONS.find((cert) => cert.level === "Expert" && !isActive(cert));

  return (
    <section id="background" aria-labelledby="background-title" data-track-section="Background" className="page-container section">
      <SectionHead
        id="background-title"
        title="Background"
        intro={
          deloitte
            ? `${deloitte.roles.length} roles at Deloitte since January 2020, alongside work with UC Irvine, ZS and IIT Bombay.`
            : undefined
        }
        aside={
          <Link href="/about" className="link-seal">
            More about me
          </Link>
        }
      />
      <div className="mt-12 grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div id="experience" className="scroll-mt-24 lg:col-span-7">
          <h3 className="t-h3">Experience</h3>
          <div className="mt-6">
            <ExperienceSummary />
          </div>
        </div>
        <div className="grid content-start gap-14 lg:col-span-5">
          <div id="certifications" className="scroll-mt-24">
            <h3 className="t-h3">Certifications</h3>
            <p className="t-small mt-2 text-ink-muted">
              {CERTIFICATION_COUNTS.active} current ({CERTIFICATION_COUNTS.activeMicrosoft} Microsoft,{" "}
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
          <div id="publications" className="scroll-mt-24">
            <h3 className="t-h3">Publications and talks</h3>
            <div className="mt-5">
              <PublicationList />
            </div>
            <p className="t-ui mt-5">
              <a
                href={youtube.href}
                target="_blank"
                rel="me noopener noreferrer"
                className="link-seal inline-flex items-center"
                data-track="social"
                data-track-platform="youtube"
                data-track-location="background"
              >
                Tutorials and talks on YouTube
                <ExternalMark />
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
