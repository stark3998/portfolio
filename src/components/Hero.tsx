import Link from "next/link";
import { HeroBadges } from "./Credentials";
import { FollowIcons } from "./FollowLinks";
import { HeroCollage } from "./HeroCollage";
import type { EntryPoint, Tracking } from "@/lib/entry-points";
import { formatPostDate } from "@/lib/post-display";
import { EMPLOYER, JOB_TITLES, LOCATION, PERSON_NAME, headlineCredentials } from "@/lib/profile";

/**
 * Home hero: who (role, employer and place, then the name as the page's only H1, the certification
 * badges and credentials that matter most, and one line on what Jatin does), the two buttons (the
 * writing, and the person on /about) and the follow links, beside a picture of the three apps on
 * wide screens; under them the two ways in ("Start here" and "Now tracking").
 * Server-rendered and static: the name and the line are visible on first paint, with no script and
 * no animation. One filled button.
 */
export default function Hero({ start, tracking }: { start: EntryPoint; tracking: Tracking }) {
  const articles = tracking.articles ?? 0;
  return (
    <section
      aria-labelledby="hero-title"
      className="page-container grid gap-10 pb-6 pt-14 sm:pt-20 lg:grid-cols-12 lg:items-center lg:gap-x-14 lg:gap-y-12 lg:pt-24"
    >
      <div className="lg:col-span-7">
        <p className="t-meta">
          {JOB_TITLES[0]} · {EMPLOYER} · {LOCATION.label}
        </p>
        <h1 id="hero-title" className="t-display mt-4 sm:mt-5">
          {PERSON_NAME}
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-7">
          <HeroBadges />
          <ul className="cred-line" aria-label="Credentials">
            {headlineCredentials().map((credential) => (
              <li key={credential}>{credential}</li>
            ))}
          </ul>
        </div>
        <p className="t-tagline mt-6 max-w-[30ch] text-ink-muted sm:mt-8">
          I secure enterprise AI and modernize identity on Microsoft Entra, and write about both.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4 sm:mt-10">
          <div className="flex flex-wrap gap-3">
            <Link href="/blog" className="btn btn-primary" data-track="cta" data-track-location="hero" data-track-action="writing">
              Read the writing
            </Link>
            <Link href="/about" className="btn btn-secondary" data-track="cta" data-track-location="hero" data-track-action="about">
              About me
            </Link>
          </div>
          <FollowIcons location="hero" />
        </div>
      </div>

      <div className="hidden lg:col-span-5 lg:block">
        <HeroCollage />
      </div>

      <dl className="entry-points lg:col-span-12">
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
    </section>
  );
}
