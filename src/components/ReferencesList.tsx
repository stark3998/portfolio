import type { Reference } from "@/lib/references";

const BACK = "↩︎"; // ↩ as text, not emoji

/**
 * The article's references, lifted out of its HTML (src/lib/references.ts): numbered like the
 * citation markers, each with its title, domain, a Microsoft Learn badge for learn.microsoft.com,
 * and the way back to where it was cited. Source links are plain, followed links that open here.
 * Its id and heading come from referencesSection: "Sources cited" (#sources) when the article has a
 * "References" heading of its own.
 */
export function ReferencesList({
  references,
  id = "references",
  title = "References",
}: {
  references: Reference[];
  id?: string;
  title?: string;
}) {
  if (references.length === 0) return null;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="references mt-16 max-w-[42rem] border-t border-rule pt-10">
      <h2 id={`${id}-title`} className="t-h3">
        {title}
      </h2>
      <ol className="mt-6 grid gap-5">
        {references.map((ref) => (
          <li key={ref.id} id={ref.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2">
            <span className="t-meta pt-px tabular-nums" aria-hidden="true">
              {ref.number}.
            </span>
            <div className="min-w-0">
              <p className="text-[0.9375rem] font-semibold leading-snug text-ink">
                <span className="sr-only">Reference {ref.number}: </span>
                {ref.url ? (
                  <a href={ref.url} className="link-quiet [overflow-wrap:anywhere]">
                    {ref.title}
                  </a>
                ) : (
                  ref.title
                )}
              </p>
              <p className="t-meta mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                {ref.domain && ref.domain.toLowerCase() !== ref.title.toLowerCase() ? <span>{ref.domain}</span> : null}
                {ref.learn ? <span className="tag tag-seal">Microsoft Learn</span> : null}
                {ref.publisher && !ref.learn ? <span>{ref.publisher}</span> : null}
                {ref.detail ? <span>{ref.detail}</span> : null}
                {ref.backrefs.length > 0 ? (
                  <span className="inline-flex flex-wrap items-center gap-0.5">
                    <span aria-hidden="true">{BACK}</span>
                    {ref.backrefs.map((backref, index) => (
                      <a
                        key={backref}
                        href={`#${backref}`}
                        className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-[var(--radius-sm)] font-semibold text-seal hover:bg-seal-wash"
                      >
                        {ref.backrefs.length === 1 ? "back" : String.fromCharCode(97 + index)}
                        <span className="sr-only">
                          {ref.backrefs.length === 1
                            ? ` to where reference ${ref.number} is cited`
                            : `: back to citation ${index + 1} of ${ref.backrefs.length} of reference ${ref.number}`}
                        </span>
                      </a>
                    ))}
                  </span>
                ) : null}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
