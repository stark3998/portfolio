import { EXPERIENCE, type Role } from "@/lib/profile";

/** The current role shows its first highlights; every other role folds them away. */
const OPEN_HIGHLIGHTS = 5;

function RoleHighlights({ role, open }: { role: Role; open: boolean }) {
  if (role.highlights.length === 0) return null;
  if (open) {
    const shown = role.highlights.slice(0, OPEN_HIGHLIGHTS);
    const more = role.highlights.slice(OPEN_HIGHLIGHTS);
    return (
      <>
        <ul className="bullets t-small mt-4">
          {shown.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
        {more.length > 0 ? (
          <details className="disclosure mt-3">
            <summary>
              <span className="when-closed">Show {more.length} more highlights</span>
              <span className="when-open">Hide {more.length} highlights</span>
            </summary>
            <ul className="bullets t-small mt-3">
              {more.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </>
    );
  }
  return (
    <details className="disclosure mt-2">
      <summary>
        <span className="when-closed">
          Show {role.highlights.length} highlight{role.highlights.length === 1 ? "" : "s"}
        </span>
        <span className="when-open">Hide highlights</span>
      </summary>
      <ul className="bullets t-small mt-3">
        {role.highlights.map((highlight) => (
          <li key={highlight}>{highlight}</li>
        ))}
      </ul>
    </details>
  );
}

function RoleEntry({ role, open }: { role: Role; open: boolean }) {
  return (
    <li className="grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
      <div className="t-meta">
        <p className="font-medium text-ink">{role.period}</p>
        <p>{role.location}</p>
      </div>
      <div className="min-w-0">
        <h4 className="t-h4 text-[1.125rem]">{role.title}</h4>
        {role.status === "current" || role.promotion ? (
          <p className="t-label mt-1.5 flex flex-wrap gap-x-3">
            {role.status === "current" ? <span className="font-semibold text-seal">Current role</span> : null}
            {role.promotion ? <span>Promoted</span> : null}
          </p>
        ) : null}
        <p className="mt-2">{role.description}</p>
        <RoleHighlights role={role} open={open} />
      </div>
    </li>
  );
}

/** The full record for /about: every employer and role, with highlights folded away except the current role's. */
export default function Experience() {
  return (
    <div className="grid gap-12">
      {EXPERIENCE.map((group) => {
        const multi = group.roles.length > 1;
        return (
          <article key={group.company} aria-labelledby={`exp-${slugify(group.company)}`}>
            <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-rule pb-3">
              <h3 id={`exp-${slugify(group.company)}`} className="t-h3">
                {group.company}
              </h3>
              {multi ? (
                <p className="t-meta">
                  {group.overallPeriod}, {group.roles.length} roles
                </p>
              ) : null}
            </header>
            <ol className="ruled-list">
              {group.roles.map((role) => (
                <RoleEntry key={role.title + role.period} role={role} open={role.status === "current"} />
              ))}
            </ol>
          </article>
        );
      })}
    </div>
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
