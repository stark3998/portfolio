import { CERTIFICATION_COUNTS, FOCUS_AREAS, PAPERS, SECURITY_FRAMEWORKS, YEARS_EXPERIENCE } from "@/lib/profile";

/**
 * The proof strip, set like the data page of a credential: labelled fields,
 * then the focus areas.
 */
export default function ProofStrip() {
  const fields = [
    {
      label: "Certifications",
      value: String(CERTIFICATION_COUNTS.total),
      detail: `${CERTIFICATION_COUNTS.microsoft} Microsoft, ${CERTIFICATION_COUNTS.claude} Claude`,
      href: "#certifications",
    },
    { label: "Experience", value: `${YEARS_EXPERIENCE} years`, detail: "Deloitte since 2020", href: "#experience" },
    {
      label: "Research",
      value: `${PAPERS.length} publications`,
      detail: "Springer, IEEE, CRC Press",
      href: "#research",
    },
    {
      label: "Frameworks",
      value: SECURITY_FRAMEWORKS.join(", "),
      detail: "Agentic AI and cloud security frameworks",
      href: undefined,
    },
  ];

  return (
    <section aria-labelledby="proof-title" className="border-y border-rule bg-raised">
      <h2 id="proof-title" className="sr-only">
        At a glance
      </h2>
      <div className="page-container py-8 md:py-10">
        <dl className="grid grid-cols-2 gap-x-5 gap-y-6 sm:gap-x-8 lg:grid-cols-4">
          {fields.map((field) => (
            <div key={field.label} className="min-w-0 border-l border-rule pl-3 sm:pl-4">
              <dt className="t-label">{field.label}</dt>
              <dd className="mt-1.5 font-display text-[1.1875rem] font-semibold leading-tight tracking-[-0.015em] [font-variation-settings:'wdth'_110] sm:text-[1.375rem]">
                {field.href ? (
                  <a href={field.href} className="link-quiet">
                    {field.value}
                  </a>
                ) : (
                  field.value
                )}
              </dd>
              <dd className="t-meta mt-1">{field.detail}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-col gap-3 border-t border-rule pt-6 md:flex-row md:items-baseline md:gap-6">
          <p id="proof-focus" className="t-label shrink-0">
            Focus areas
          </p>
          <ul className="flex flex-wrap gap-x-2 gap-y-2" aria-labelledby="proof-focus">
            {FOCUS_AREAS.map((area) => (
              <li key={area.title} className="t-ui rounded-full border border-rule-strong/60 px-3 py-1 text-ink">
                {area.short}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
