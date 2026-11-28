import Link from "next/link";
import { CERTIFICATION_COUNTS, PAPERS, YEARS_EXPERIENCE } from "@/lib/profile";

/**
 * Four facts a recruiter checks first, each linked to the detail on /about. Every figure comes
 * from src/lib/profile.ts (the migration figure is the Okta-to-Entra highlight of the current role).
 */
const POINTS = [
  {
    value: String(CERTIFICATION_COUNTS.active),
    label: "active certifications",
    detail:
      `${CERTIFICATION_COUNTS.activeMicrosoft} Microsoft, ${CERTIFICATION_COUNTS.activeClaude} Claude` +
      (CERTIFICATION_COUNTS.expiredMicrosoft > 0
        ? `; ${CERTIFICATION_COUNTS.expiredMicrosoft} more Microsoft earned, now expired`
        : ""),
    href: "/about#certifications",
  },
  {
    value: YEARS_EXPERIENCE,
    label: "years of experience",
    detail: "At Deloitte since 2020",
    href: "/about#experience",
  },
  {
    value: "~2,000",
    label: "application instances",
    detail: "In an Okta-to-Entra migration I directed",
    href: "/about#experience",
  },
  {
    value: String(PAPERS.length),
    label: "publications",
    detail: "Springer, IEEE, CRC Press",
    href: "/about#publications",
  },
] as const;

export default function ProofPoints({ className = "" }: { className?: string }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-4 lg:gap-x-10 ${className}`} aria-label="At a glance">
      {POINTS.map((point) => (
        <li key={point.label} className="min-w-0">
          <Link href={point.href} className="group block">
            <span className="block text-[1.75rem] font-bold leading-none tracking-[-0.04em] text-ink tabular-nums sm:text-[2rem]">
              {point.value}
            </span>
            <span className="mt-2 block text-[0.9375rem] font-semibold leading-snug text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-seal">
              {point.label}
            </span>
            <span className="t-meta mt-0.5 block">{point.detail}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
