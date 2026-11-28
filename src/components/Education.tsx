import { EDUCATION } from "@/lib/profile";

/** Degrees, with GPA and coursework (/about). */
export default function Education() {
  return (
    <ol className="ruled-list border-y border-rule">
      {EDUCATION.map((item) => (
        <li key={item.institution} className="grid gap-x-8 gap-y-2 py-6 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
          <div className="t-meta">
            <p className="font-medium text-ink">{item.period}</p>
            <p>{item.location}</p>
          </div>
          <div className="min-w-0">
            <h3 className="t-h4 text-[1.125rem]">{item.institution}</h3>
            <p className="mt-1">
              {item.degree}
              {item.gpa ? <span className="text-ink-muted">, GPA {item.gpa}</span> : null}
            </p>
            {item.courses?.length ? (
              <p className="t-small mt-3 text-ink-muted">
                <span className="font-semibold text-ink">Coursework:</span> {item.courses.join(", ")}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
