import type { ReactNode } from "react";

/** A section's heading row: the H2 and a short intro, and on the right a link to everything. */
export function SectionHead({
  id,
  title,
  intro,
  aside,
}: {
  /** The heading's id (the section's aria-labelledby). */
  id: string;
  title: string;
  intro?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div className="max-w-2xl">
        <h2 id={id} className="t-h2">
          {title}
        </h2>
        {intro ? <p className="mt-3 text-ink-muted">{intro}</p> : null}
      </div>
      {aside ? <div className="t-ui flex flex-wrap gap-x-6 gap-y-2">{aside}</div> : null}
    </div>
  );
}
