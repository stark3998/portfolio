import Link from "next/link";
import { SectionHead } from "./SectionHead";
import { CAREER_BEFORE, CURRENT_ROLE, EMPLOYER, WORK_AREAS } from "@/lib/profile";
import { topic, type TopicId } from "@/lib/topics";

/** "9 articles on identity"; "Writing on identity" when the count is unknown or zero. */
function writingLabel(id: TopicId, counts: Partial<Record<TopicId, number>> | null): string {
  const noun = topic(id).noun;
  const n = counts?.[id] ?? 0;
  return n > 0 ? `${n} ${n === 1 ? "article" : "articles"} on ${noun}` : `Writing on ${noun}`;
}

/** A link label and its arrow: the last word and the arrow never part at a line break. */
function WithArrow({ text }: { text: string }) {
  const cut = text.lastIndexOf(" ") + 1;
  return (
    <span>
      {text.slice(0, cut)}
      <span className="whitespace-nowrap">
        {text.slice(cut)}
        <span aria-hidden="true" className="entry-arrow">
          →
        </span>
      </span>
    </span>
  );
}

/**
 * "What I work on", right under the hero: the day job. One sentence on the current role, then its
 * three parts (WORK_AREAS, shortened from the role's highlights), each ending in the topic hub where
 * Jatin writes about it, then the record before this role and the way into /about. Server-rendered;
 * the ruled rows are the hero's own (.entry-points).
 */
export default function WorkAreas({ counts }: { counts: Partial<Record<TopicId, number>> | null }) {
  if (WORK_AREAS.length === 0) return null;
  const description = CURRENT_ROLE.description.charAt(0).toLowerCase() + CURRENT_ROLE.description.slice(1);
  return (
    <section id="focus" aria-labelledby="focus-title" data-track-section="What I work on" className="page-container section">
      <SectionHead id="focus-title" title="What I work on" intro={`At ${EMPLOYER}, I'm ${description}`} />

      <ul className="mt-10 grid gap-y-10 lg:grid-cols-3 lg:gap-x-10">
        {WORK_AREAS.map((area) => (
          <li key={area.topic} className="flex flex-col border-t border-rule pt-6">
            <h3 className="t-h3">{area.title}</h3>
            <ul className="bullets t-small mt-4 text-ink-muted">
              {area.points.map((point) => (
                <li key={point.text}>{point.text}</li>
              ))}
            </ul>
            <p className="mt-auto pt-5">
              <Link
                href={`/topics/${area.topic}`}
                className="entry-link inline-flex min-h-11 items-center"
                data-track="cta"
                data-track-location="what-i-work-on"
                data-track-action={`topic-${area.topic}`}
              >
                <WithArrow text={writingLabel(area.topic, counts)} />
              </Link>
            </p>
          </li>
        ))}
      </ul>

      <dl className="entry-points mt-12">
        <div>
          <dt>Before this</dt>
          <dd>
            <ol className="grid gap-2">
              {CAREER_BEFORE.map((line) => (
                <li key={line.text} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-4">
                  <span className="t-meta tabular-nums">{line.years}</span>
                  <span className="t-ui text-ink">{line.text}</span>
                </li>
              ))}
            </ol>
          </dd>
        </div>
        <div>
          <dt>In full</dt>
          <dd>
            <Link
              href="/about#experience"
              className="entry-link hit-area"
              data-track="cta"
              data-track-location="what-i-work-on"
              data-track-action="about-experience"
            >
              <WithArrow text="Every role and highlight, on the About page" />
            </Link>
          </dd>
        </div>
      </dl>
    </section>
  );
}
