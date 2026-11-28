import { EXPERIENCE } from "@/lib/profile";

/** "Jun 2026 — Present" -> "2026 – now"; "Jan — Apr 2020" -> "2020". */
function years(period: string): string {
  const found = period.match(/\d{4}/gu) ?? [];
  const first = found[0];
  const last = /present/iu.test(period) ? "now" : found[found.length - 1];
  if (!first) return period;
  return first === last || !last ? first : `${first} – ${last}`;
}

/** The home page leaves out the two internships before 2020; /about lists everything. */
const SUMMARY_GROUPS = 4;

/**
 * The roles in one compact list: title and years, grouped by employer (the full record with
 * highlights is on /about).
 */
export function ExperienceSummary() {
  return (
    <ol className="grid gap-7">
      {EXPERIENCE.slice(0, SUMMARY_GROUPS).map((group) => (
        <li key={group.company}>
          <p className="flex items-baseline justify-between gap-4 border-b border-rule pb-2">
            <span className="t-h4">{group.company}</span>
            <span className="t-meta tabular-nums">{years(group.overallPeriod)}</span>
          </p>
          <ol className="mt-1">
            {group.roles.map((role) => (
              <li key={role.title + role.period} className="flex items-baseline justify-between gap-4 py-1.5">
                <span className="t-small text-ink">
                  {role.title}
                  {role.status === "current" ? <span className="tag tag-seal ml-2 align-[0.1em]">Current</span> : null}
                </span>
                <span className="t-meta shrink-0 tabular-nums">{years(role.period)}</span>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}
