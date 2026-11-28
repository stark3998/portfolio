import Link from "next/link";
import type { ContentItemMeta } from "@/lib/content";
import { formatPostDate } from "@/lib/post-display";

function hrefFor(item: ContentItemMeta): string {
  return item.type === "artifact" ? `/ai/${item.slug}` : `/blog/${item.slug}`;
}

/** One entry in a content list (AI artifacts, articles). */
export function ContentCard({
  item,
  hideCategory,
  headingLevel = 2,
}: {
  item: ContentItemMeta;
  hideCategory?: string;
  headingLevel?: 2 | 3;
}) {
  const isArtifact = item.type === "artifact";
  const Heading = headingLevel === 3 ? "h3" : "h2";

  return (
    <article className="relative grid gap-2 py-7 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-8">
      <div className="t-meta flex flex-wrap gap-x-3 gap-y-1 sm:flex-col">
        {item.publishedAt ? <time dateTime={item.publishedAt}>{formatPostDate(item.publishedAt)}</time> : null}
        {isArtifact ? <span className="font-semibold text-ink">Interactive artifact</span> : null}
      </div>
      <div className="min-w-0">
        <Heading className="t-h3">
          <Link href={hrefFor(item)} className="link-quiet after:absolute after:inset-0 after:content-['']">
            {item.title}
          </Link>
        </Heading>
        {item.excerpt ? <p className="t-small mt-2 measure text-ink-muted">{item.excerpt}</p> : null}
        {item.category && item.category !== "General" && item.category !== hideCategory ? (
          <p className="mt-3">
            <span className="tag">{item.category}</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}
