/* eslint-disable @next/next/no-img-element -- Credly badge images: remote, small, lazy-loaded below the fold. */
import { ExternalMark } from "./ExternalMark";
import { CERTIFICATIONS, type Certification } from "@/lib/profile";

/** The certification badges as a wall of links to Credly, where each one can be verified. */
export function CertificationBadges({ size = 64 }: { size?: number }) {
  return (
    <ul className="flex flex-wrap gap-2.5" aria-label="Certifications, each verifiable on Credly">
      {CERTIFICATIONS.map((cert) => (
        <li key={cert.title}>
          <a
            href={cert.url}
            target="_blank"
            rel="noopener noreferrer"
            title={cert.title}
            className="block rounded-full transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            data-track="certification"
            data-track-label={cert.title}
          >
            <img
              src={cert.image}
              alt={`${cert.title}, verify on Credly (opens in a new tab)`}
              width={size}
              height={size}
              loading="lazy"
              decoding="async"
              style={{ width: size, height: size }}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}

function CertificationRow({ cert }: { cert: Certification }) {
  return (
    <li>
      <a
        href={cert.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-4 py-3"
        data-track="certification"
        data-track-label={cert.title}
      >
        <img src={cert.image} alt="" width={52} height={52} loading="lazy" decoding="async" className="size-13 shrink-0" />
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

/** Every certification by program, with its level and a link to verify it (/about). */
export function CertificationList() {
  const programs = [
    { program: "Microsoft", label: "Microsoft Certified" },
    { program: "Claude", label: "Claude Certified" },
  ] as const;
  return (
    <div className="grid gap-10">
      {programs.map(({ program, label }) => {
        const certs = CERTIFICATIONS.filter((cert) => cert.program === program);
        return (
          <section key={program} aria-labelledby={`certs-${program.toLowerCase()}`}>
            <h3 id={`certs-${program.toLowerCase()}`} className="t-h4 flex items-baseline justify-between border-b border-rule pb-3">
              {label}
              <span className="t-meta font-normal">{certs.length}</span>
            </h3>
            <ul className="mt-1 grid gap-x-8 sm:grid-cols-2">
              {certs.map((cert) => (
                <CertificationRow key={cert.title} cert={cert} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
