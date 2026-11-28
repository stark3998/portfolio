import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  title: string;
  /** One or two sentences under the heading: what this section is. */
  intro?: ReactNode;
  /** Extra content under the intro, e.g. a link to the full list. */
  headExtra?: ReactNode;
  children: ReactNode;
  /** Draw the hairline that separates this section from the one above. */
  rule?: boolean;
}

/**
 * A home-page section in the margin-head layout: the heading column on the
 * left (sticky on wide screens), the content on the right.
 */
export default function Section({ id, title, intro, headExtra, children, rule = true }: SectionProps) {
  const headingId = `${id}-title`;
  return (
    <section id={id} aria-labelledby={headingId} data-track-section={title} className="scroll-mt-16">
      <div className="page-container">
        <div className={`section section-grid ${rule ? "border-t border-rule" : ""}`}>
          <div className="section-head">
            <h2 id={headingId} className="t-h2">
              {title}
            </h2>
            {intro ? <div className="t-small mt-4 max-w-[38ch] text-ink-muted">{intro}</div> : null}
            {headExtra ? <div className="mt-6">{headExtra}</div> : null}
          </div>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </section>
  );
}
