import Link from "next/link";
import type { ContentItemMeta } from "@/lib/content";

function hrefFor(item: ContentItemMeta): string {
  return item.type === "artifact" ? `/ai/${item.slug}` : `/blog/${item.slug}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** One entry in a content list (AI artifacts, articles). */
export function ContentCard({ item, hideCategory }: { item: ContentItemMeta; hideCategory?: string }) {
  const isArtifact = item.type === "artifact";

  return (
    <article className="relative grid gap-2 py-7 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-8">
      <div className="t-meta flex flex-wrap gap-x-3 gap-y-1 sm:flex-col">
        {item.publishedAt ? <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time> : null}
        <span className="font-semibold text-ink">{isArtifact ? "Interactive artifact" : "Article"}</span>
      </div>
      <div className="min-w-0">
        <h2 className="t-h3">
          <Link href={hrefFor(item)} className="link-quiet after:absolute after:inset-0 after:content-['']">
            {item.title}
          </Link>
        </h2>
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
