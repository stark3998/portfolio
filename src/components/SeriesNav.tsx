import Link from "next/link";
import type { BlogPostMeta, Series } from "@/lib/blog-types";

/**
 * Where a post sits in its series: every part, the rendered ones linked, the current one marked,
 * with the previous and next parts. Parts that are not published (yet) are listed without a link.
 */
export function SeriesNav({
  series,
  slug,
  parts,
}: {
  series: Series;
  slug: string;
  /** The rendered parts of the series, in part order (post-display seriesParts). */
  parts: Pick<BlogPostMeta, "slug" | "title" | "series">[];
}) {
  const total = Math.max(series.total ?? 0, series.part, ...parts.map((part) => part.series?.part ?? 0));
  const byPart = new Map(parts.map((part) => [part.series?.part ?? 0, part]));
  const previous = byPart.get(series.part - 1);
  const next = byPart.get(series.part + 1);

  return (
    <nav id="series" aria-labelledby="series-title" className="mt-12 max-w-[42rem] scroll-mt-24 rounded-[var(--radius-xl)] bg-mist p-6 sm:p-7">
      <p className="t-label">
        Series, part {series.part} of {total}
      </p>
      <h2 id="series-title" className="t-h3 mt-1">
        {series.title}
      </h2>
      <ol className="mt-4 grid gap-1.5">
        {Array.from({ length: total }, (_, index) => index + 1).map((number) => {
          const part = byPart.get(number);
          const current = number === series.part || (part !== undefined && part.slug === slug);
          return (
            <li key={number} className="t-small flex gap-3">
              <span className="w-5 shrink-0 tabular-nums text-ink-muted">{number}</span>
              {current ? (
                <span aria-current="page" className="font-semibold text-ink">
                  {part?.title ?? "This article"}
                </span>
              ) : part ? (
                <Link href={`/blog/${part.slug}`} className="link text-ink">
                  {part.title}
                </Link>
              ) : (
                <span className="text-ink-muted">Not published yet</span>
              )}
            </li>
          );
        })}
      </ol>
      {previous || next ? (
        <p className="t-ui mt-5 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-rule pt-4">
          {previous ? (
            <Link href={`/blog/${previous.slug}`} className="link-seal" rel="prev">
              Previous: part {series.part - 1}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/blog/${next.slug}`} className="link-seal" rel="next">
              Next: part {series.part + 1}
            </Link>
          ) : null}
        </p>
      ) : null}
    </nav>
  );
}
