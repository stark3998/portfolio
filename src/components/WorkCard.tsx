import { ExternalMark } from "./ExternalMark";
import { Morph } from "./Morph";
import { MorphLink } from "./MorphLink";
import { WorkShot } from "./WorkShot";
import { morphType } from "@/lib/transitions";
import { COLD_START_NOTE, displayHost, type WorkItem } from "@/lib/work";

/** How much of the stack a card names; /work lists all of it. */
const CARD_STACK = 3;

/**
 * One app in the home showcase: screenshot, live address, name, tagline, the main parts of its
 * stack and its links. The name links to the app's section on /work (the whole card is the target),
 * where the story is told in full, and the screenshot and name travel there with it.
 */
export function WorkCard({ item, headingLevel = 3 }: { item: WorkItem; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const titleId = `work-${item.id}-title`;
  return (
    <article className="work-card p-2" aria-labelledby={titleId}>
      <WorkShot item={item} layout="card" />
      <div className="flex flex-1 flex-col px-3 pb-4 pt-5 sm:px-4">
        <p className="t-meta flex items-center gap-2">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-seal" />
          <span className="sr-only">Live at </span>
          {displayHost(item.url)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Morph kind="work" part="title" id={item.id}>
            <Heading id={titleId} className="t-h3">
              <MorphLink
                href={`/work#${item.id}`}
                morph={morphType("work", item.id)}
                className="card-link"
                data-track="cta"
                data-track-location="work-showcase"
                data-track-action={item.id}
              >
                {item.name}
              </MorphLink>
            </Heading>
          </Morph>
          {item.status ? <span className="tag tag-seal">{item.status}</span> : null}
        </div>
        <p className="t-small mt-2 text-ink-muted">{item.tagline}</p>
        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={`${item.name} is built with`}>
          {item.stack.slice(0, CARD_STACK).map((tech) => (
            <li key={tech} className="tag">
              {tech}
            </li>
          ))}
        </ul>
        {item.coldStart ? <p className="t-meta mt-4">{COLD_START_NOTE}</p> : null}
        <p className="above-card-link mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-5 t-ui">
          <a
            href={item.url}
            target="_blank"
            rel="noopener"
            className="link-seal inline-flex min-h-11 items-center"
            data-track="event"
            data-track-name="work_visit"
            data-track-label={item.id}
          >
            {item.status ? "Open the app" : "Visit the site"}
            <ExternalMark />
          </a>
          {item.source ? (
            <a
              href={item.source}
              target="_blank"
              rel="noopener"
              className="link-seal inline-flex min-h-11 items-center"
              data-track="event"
              data-track-name="work_source"
              data-track-label={item.id}
            >
              Source on GitHub
              <ExternalMark />
            </a>
          ) : null}
        </p>
      </div>
    </article>
  );
}
