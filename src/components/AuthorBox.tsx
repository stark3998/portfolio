import Link from "next/link";
import { FollowLinks } from "./FollowLinks";
import { Monogram } from "./Monogram";
import { EDITORIAL_PATH } from "@/lib/editorial";
import {
  CERTIFICATIONS,
  CERTIFICATION_COUNTS,
  DISCLAIMER,
  EMPLOYER,
  EXAMS_PASSED,
  JOB_TITLES,
  PERSON_NAME,
  examPassedSentence,
  isActive,
} from "@/lib/profile";

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * Who wrote the article (or, for an AI-drafted summary from the earlier pipeline, who published
 * it), with credentials, the way to follow along and the route to /about.
 */
export function AuthorBox({ role = "author" }: { role?: "author" | "publisher" }) {
  // Current certifications by count; the expired ones as earned, with the expert-level ones named.
  const expired = CERTIFICATIONS.filter((cert) => !isActive(cert));
  const expiredExperts = expired.filter((cert) => cert.level === "Expert").map((cert) => cert.title);
  const expiredYears = [...new Set(expired.map((cert) => String(cert.earned)))].sort();
  const current = [
    CERTIFICATION_COUNTS.activeClaude > 0 ? `${CERTIFICATION_COUNTS.activeClaude} Claude` : "",
    CERTIFICATION_COUNTS.activeMicrosoft > 0 ? `${CERTIFICATION_COUNTS.activeMicrosoft} Microsoft` : "",
  ].filter(Boolean);
  return (
    <aside aria-labelledby="author-title" className="rounded-[var(--radius-xl)] border border-rule p-6 sm:p-7">
      <div className="flex items-start gap-4">
        <Monogram />
        <div className="min-w-0">
          <p className="t-label">{role === "author" ? "Written by" : "Published by"}</p>
          <h2 id="author-title" className="t-h3 mt-0.5">
            <Link href="/about" className="link-quiet">
              {PERSON_NAME}
            </Link>
          </h2>
          <p className="t-small mt-2 text-ink-muted">
            {JOB_TITLES.join(" and ")} at {EMPLOYER}, working on enterprise AI security and governance and Microsoft
            Entra identity modernization.
          </p>
          <p className="t-small mt-2 text-ink-muted">
            {current.length > 0 ? `${joinList(current)} certifications` : "Certifications"}
            {expired.length > 0
              ? `, and ${expired.length} more earned in ${joinList(expiredYears)} that have since expired` +
                (expiredExperts.length > 0 ? `, ${joinList(expiredExperts)} among them` : "")
              : ""}
            ,{" "}
            <Link href="/about#certifications" className="link text-ink">
              each verifiable on Credly
            </Link>
            .{EXAMS_PASSED.map((exam) => ` ${examPassedSentence(exam)}.`)}
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 sm:pl-[5.25rem]">
        <FollowLinks location="author-box" ids={["linkedin", "rss"]} />
        <Link href="/about" className="link-seal t-ui inline-flex min-h-11 items-center">
          About Jatin
        </Link>
        <Link href={EDITORIAL_PATH} className="link-seal t-ui inline-flex min-h-11 items-center">
          Editorial standards
        </Link>
      </div>
      <p className="t-meta mt-4 border-t border-rule pt-4 sm:pl-[5.25rem]">{DISCLAIMER}</p>
    </aside>
  );
}
