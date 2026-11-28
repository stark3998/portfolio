import Link from "next/link";
import Rosette from "./Rosette";
import { ExternalMark } from "./ExternalMark";
import { EMPLOYER, JOB_TITLES, LOCATION, PERSON_NAME, socialProfile } from "@/lib/profile";

/**
 * Home hero: the name as the page's only H1, one positioning line, the role,
 * and the two routes most visitors want (the writing, and a way to reach
 * Jatin). Fully server-rendered and visible on first paint; only the seal
 * animates, and only for visitors who have not asked for reduced motion.
 */
export default function Hero() {
  const linkedin = socialProfile("linkedin");

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div className="page-container relative grid items-center gap-x-12 pb-16 pt-12 sm:pt-16 md:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:pt-24 xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
        {/* Small screens: a faint underprint behind the text, as on a banknote. Wide screens: the seal beside it. */}
        <Rosette className="pointer-events-none absolute -right-28 -top-10 w-[22rem] opacity-[0.22] sm:-right-24 sm:-top-6 sm:w-[26rem] sm:opacity-30 lg:relative lg:right-auto lg:top-auto lg:order-2 lg:w-full lg:opacity-100" />

        <div className="relative lg:order-1">
          <h1 id="hero-title" className="t-display">
            {PERSON_NAME}
          </h1>

          <p className="t-lede mt-7 max-w-[28ch] sm:mt-9">
            I lead enterprise AI security governance and Microsoft Entra identity modernization.
          </p>

          <p className="t-ui mt-5 max-w-[46ch] text-ink-muted">
            {JOB_TITLES.join(" and ")} at {EMPLOYER}, based in {LOCATION.label}.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href="/blog"
              className="btn btn-primary"
              data-track="cta"
              data-track-location="hero"
              data-track-action="writing"
            >
              Read my writing
            </Link>
            <Link
              href="/contact"
              className="btn btn-secondary"
              data-track="cta"
              data-track-location="hero"
              data-track-action="contact"
            >
              Get in touch
            </Link>
            <a
              href={linkedin.href}
              target="_blank"
              rel="me noopener noreferrer"
              className="t-ui link inline-flex min-h-11 items-center font-semibold sm:ml-1 sm:px-1"
              data-track="social"
              data-track-platform="linkedin"
              data-track-location="hero"
            >
              LinkedIn profile
              <ExternalMark />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
