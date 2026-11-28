import Link from "next/link";
import { ExternalMark } from "./ExternalMark";
import { EMPLOYER, JOB_TITLES, PERSON_NAME, socialProfile } from "@/lib/profile";

/** Who wrote the article, with the way back to the rest of the site. */
export function AuthorBox() {
  const linkedin = socialProfile("linkedin");
  return (
    <aside aria-labelledby="author-title" className="surface p-6 sm:p-7">
      <p className="t-label">Written by</p>
      <h2 id="author-title" className="t-h3 mt-1">
        <Link href="/" className="link-quiet">
          {PERSON_NAME}
        </Link>
      </h2>
      <p className="t-small mt-2 text-ink-muted">
        {JOB_TITLES.join(" and ")} at {EMPLOYER}, working on enterprise AI security and governance and Microsoft Entra
        identity modernization.
      </p>
      <ul className="t-ui mt-4 flex flex-wrap gap-x-6 gap-y-1">
        <li>
          <Link href="/" className="link inline-flex min-h-11 items-center font-semibold">
            About Jatin
          </Link>
        </li>
        <li>
          <Link href="/blog" className="link inline-flex min-h-11 items-center font-semibold">
            All writing
          </Link>
        </li>
        <li>
          <a
            href={linkedin.href}
            target="_blank"
            rel="me noopener noreferrer"
            className="link inline-flex min-h-11 items-center font-semibold"
            data-track="social"
            data-track-platform="linkedin"
            data-track-location="author-box"
          >
            LinkedIn
            <ExternalMark />
          </a>
        </li>
      </ul>
    </aside>
  );
}
