/* eslint-disable @next/next/no-img-element -- Credly badge images: remote, small, lazy-loaded below the fold. */
import Section from "./Section";
import { ExternalMark } from "./ExternalMark";
import { CERTIFICATIONS, CERTIFICATION_COUNTS, type Certification } from "@/lib/profile";

const PROGRAMS = [
  { program: "Microsoft", label: "Microsoft Certified" },
  { program: "Claude", label: "Claude Certified" },
] as const;

function Badge({ cert }: { cert: Certification }) {
  return (
    <li>
      <a
        href={cert.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-4 rounded-[var(--radius-lg)] py-3 pr-2"
        data-track="certification"
        data-track-label={cert.title}
      >
        <img
          src={cert.image}
          alt=""
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
          className="size-14 shrink-0"
        />
        <span className="min-w-0">
          <span className="t-ui block font-semibold leading-snug text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-seal">
            {cert.title}
          </span>
          <span className="t-meta mt-0.5 inline-flex items-center">
            {cert.level}, verify on Credly
            <ExternalMark />
          </span>
        </span>
      </a>
    </li>
  );
}

export default function Certifications() {
  return (
    <Section
      id="certifications"
      title="Certifications"
      intro={`${CERTIFICATION_COUNTS.microsoft} Microsoft certifications across architecture, security, development and data, plus ${CERTIFICATION_COUNTS.claude} Claude certifications (Associate and Architect).`}
    >
      <div className="grid gap-10">
        {PROGRAMS.map(({ program, label }) => {
          const certs = CERTIFICATIONS.filter((cert) => cert.program === program);
          return (
            <section key={program} aria-labelledby={`certs-${program.toLowerCase()}`}>
              <h3
                id={`certs-${program.toLowerCase()}`}
                className="t-label flex items-baseline justify-between border-b border-rule-strong/70 pb-3 text-[0.9375rem] font-semibold text-ink"
              >
                {label}
                <span className="t-meta font-normal">{certs.length}</span>
              </h3>
              <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
                {certs.map((cert) => (
                  <Badge key={cert.title} cert={cert} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </Section>
  );
}
