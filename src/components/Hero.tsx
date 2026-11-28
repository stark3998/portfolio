import Link from "next/link";
import IdentityStrip from "./IdentityStrip";
import ProofPoints from "./ProofPoints";
import type { EntryPoint, Tracking } from "@/lib/entry-points";
import { formatPostDate } from "@/lib/post-display";
import { PERSON_NAME } from "@/lib/profile";

/**
 * Home hero: the name as the page's only H1 and one line on what Jatin does, the two ways in
 * ("Start here" and "Now tracking"), then the identity strip (role, place, follow links) and four
 * proof points. Server-rendered and static: the name and the line are visible on first paint, with
 * no script and no animation.
 */
export default function Hero({ start, tracking }: { start: EntryPoint; tracking: Tracking }) {
  const articles = tracking.articles ?? 0;
  return (
    <section aria-labelledby="hero-title" className="page-container pb-6 pt-14 sm:pt-20 lg:pt-28">
      <h1 id="hero-title" className="t-display">
        {PERSON_NAME}
      </h1>
      <p className="mt-6 max-w-[30ch] text-[clamp(1.375rem,1.1rem+1.25vw,2.125rem)] font-[450] leading-[1.25] tracking-[-0.022em] text-ink-muted sm:mt-8">
        I secure enterprise AI and modernize identity on Microsoft Entra, and write about both.
      </p>
      <div className="mt-8 flex flex-wrap gap-3 sm:mt-10">
        <Link href="/blog" className="btn btn-primary" data-track="cta" data-track-location="hero" data-track-action="writing">
          Read the writing
        </Link>
        <Link href="/work" className="btn btn-secondary" data-track="cta" data-track-location="hero" data-track-action="work">
          See the work
        </Link>
      </div>

      <dl className="entry-points mt-10 sm:mt-12">
        <div>
          <dt>Start here</dt>
          <dd>
            <Link
              href={start.href}
              className="entry-link"
              data-track="cta"
              data-track-location="hero"
              data-track-action="start-here"
            >
              {start.title}
              <span aria-hidden="true" className="entry-arrow">
                →
              </span>
            </Link>
          </dd>
        </div>
        <div>
          <dt>
            <span aria-hidden="true" className="live-dot" />
            Now tracking
          </dt>
          <dd>
            <Link
              href={tracking.href}
              className="entry-link"
              data-track="cta"
              data-track-location="hero"
              data-track-action="now-tracking"
            >
              {tracking.title}
              <span aria-hidden="true" className="entry-arrow">
                →
              </span>
            </Link>
            {articles || tracking.updated ? (
              <span className="t-meta block sm:ml-3 sm:inline">
                {articles ? `${articles} ${articles === 1 ? "article" : "articles"}` : null}
                {articles && tracking.updated ? ", updated " : null}
                {!articles && tracking.updated ? "Updated " : null}
                {tracking.updated ? (
                  <time dateTime={tracking.updated.toISOString()}>
                    {formatPostDate(tracking.updated.toISOString(), "long")}
                  </time>
                ) : null}
              </span>
            ) : null}
          </dd>
        </div>
      </dl>

      <IdentityStrip className="mt-12 sm:mt-16" />
      <ProofPoints className="mt-10 px-1 sm:mt-12" />
    </section>
  );
}
