/* eslint-disable @next/next/no-img-element -- self-hosted 128 px WebP badges (public/badges), small and lazy-loaded below the fold. */
import { ExternalMark } from "./ExternalMark";
import { CERTIFICATIONS, heroBadges, isActive, type Certification } from "@/lib/profile";

/** "Expired in 2024" for a certification that lapsed, nothing for a current one. */
export function expiredLabel(cert: Certification): string | null {
  return isActive(cert) || !cert.expires ? null : `Expired in ${cert.expires.slice(0, 4)}`;
}

/**
 * The badges under the name on the home page (HERO_BADGES), in colour and loaded with the page,
 * each a link to its Credly badge.
 */
export function HeroBadges() {
  return (
    <ul className="flex items-center gap-2.5 sm:gap-3" aria-label="Certifications earned, each verifiable on Credly">
      {heroBadges().map((cert) => (
        <li key={cert.title}>
          <a
            href={cert.url}
            target="_blank"
            rel="noopener noreferrer"
            title={cert.title}
            className="block rounded-full transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            data-track="certification"
            data-track-label={cert.title}
            data-track-location="hero"
          >
            <img
              src={cert.image}
              alt={`${cert.title}, verify on Credly (opens in a new tab)`}
              width={56}
              height={56}
              decoding="async"
              className="size-12 sm:size-14"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * The current certifications' badges, each a link to Credly where it can be verified. They stay
 * grey until hovered or focused, so they do not outshout the work; /about lists every certification,
 * the expired ones included.
 */
export function CertificationBadges({ size = 64 }: { size?: number }) {
  const current = CERTIFICATIONS.filter((cert) => isActive(cert));
  return (
    <ul className="flex flex-wrap gap-2.5" aria-label="Current certifications, each verifiable on Credly">
      {current.map((cert) => (
        <li key={cert.title}>
          <a
            href={cert.url}
            target="_blank"
            rel="noopener noreferrer"
            title={cert.title}
            className="group block rounded-full transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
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
              className="opacity-90 grayscale-[85%] transition-[filter,opacity] duration-200 group-hover:opacity-100 group-hover:grayscale-0 group-focus-visible:opacity-100 group-focus-visible:grayscale-0 motion-reduce:transition-none"
              style={{ width: size, height: size }}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}

function CertificationRow({ cert }: { cert: Certification }) {
  const expired = expiredLabel(cert);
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
        {/* The link's text names the certification, so screen readers skip the badge (aria-hidden); the
            alt still describes it for search engines and image search (Bing reports an empty alt as missing). */}
        <img
          src={cert.image}
          alt={`${cert.title} certification badge`}
          aria-hidden="true"
          width={52}
          height={52}
          loading="lazy"
          decoding="async"
          className={`size-13 shrink-0 ${expired ? "opacity-60 grayscale" : ""}`}
        />
        <span className="min-w-0">
          <span className="t-ui block font-semibold leading-snug text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-seal">
            {cert.title}
          </span>
          <span className="t-meta mt-0.5 block">
            {cert.level}, earned in {cert.earned}
            {expired ? (
              <>
                , <strong className="font-semibold text-ink">{expired.toLowerCase()}</strong>
              </>
            ) : null}
            , verify on Credly
            <ExternalMark />
          </span>
        </span>
      </a>
    </li>
  );
}

/** Every certification by program, with its level, the year earned, whether it expired and a link to verify it (/about). */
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
          <div key={program}>
            <h3 className="t-h4 flex items-baseline justify-between border-b border-rule pb-3">
              {label}
              <span className="t-meta font-normal">
                <span className="sr-only">: </span>
                {certs.length}
                <span className="sr-only"> {certs.length === 1 ? "certification" : "certifications"}</span>
              </span>
            </h3>
            <ul className="mt-1 grid gap-x-8 sm:grid-cols-2">
              {certs.map((cert) => (
                <CertificationRow key={cert.title} cert={cert} />
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
