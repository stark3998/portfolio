import { FollowLinks } from "./FollowLinks";
import { Monogram } from "./Monogram";
import { EMPLOYER, JOB_TITLES, LOCATION } from "@/lib/profile";

/**
 * Who Jatin is at a glance, under the name: the monogram, role and place, and the ways to follow
 * along (LinkedIn, GitHub, X, RSS).
 */
export default function IdentityStrip({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex flex-col gap-5 rounded-[var(--radius-xl)] border border-rule bg-raised p-4 sm:p-5 md:flex-row md:items-center md:justify-between md:gap-8 ${className}`}
    >
      <div className="flex min-w-0 items-center gap-4">
        <Monogram />
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-semibold leading-snug tracking-[-0.01em] text-ink [text-wrap:balance]">
            {JOB_TITLES.join(" and ")}
          </p>
          <p className="t-meta mt-0.5">
            {EMPLOYER}, {LOCATION.label}
          </p>
        </div>
      </div>
      <FollowLinks location="identity-strip" className="md:shrink-0 md:justify-end lg:flex-nowrap" />
    </div>
  );
}
