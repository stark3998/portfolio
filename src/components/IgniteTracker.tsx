import Link from "next/link";
import type { BlogPostMeta } from "@/lib/blog-types";
import { announcementAnchor, type IgniteAnnouncement } from "@/lib/ignite2026";
import { formatPostDate } from "@/lib/post-display";

/**
 * The Ignite 2026 announcements as a status table (src/lib/ignite2026.ts): one row per
 * announcement, each with its own anchor, its status (and the day it was last checked, when the
 * row says), the day it was announced, Microsoft's sources and the article on this site that covers
 * it. A related post that is not rendered (not published yet, or retired) is left out rather than
 * linked to a 404. The hub's "Updated" date is in the page header (src/app/ignite-2026/page.tsx).
 */
export function IgniteTracker({
  announcements,
  posts,
}: {
  announcements: readonly IgniteAnnouncement[];
  posts: readonly Pick<BlogPostMeta, "slug" | "title">[];
}) {
  if (announcements.length === 0) return null;
  const titles = new Map(posts.map((post) => [post.slug, post.title]));
  return (
    <section id="announcements" aria-labelledby="announcements-title" className="mt-12">
      <h2 id="announcements-title" className="t-h2">
        Announcements
      </h2>
      <p className="mt-3 max-w-2xl text-ink-muted">
        Each announcement with its status, the day Microsoft announced it and Microsoft&apos;s own sources. Every row has
        its own link.
      </p>
      <div className="data-scroll mt-6" tabIndex={0} role="region" aria-labelledby="announcements-title">
        <table className="data-table">
          <caption className="sr-only">
            Microsoft Ignite 2026 announcements: product, feature, status, date announced, official sources and the
            article on this site
          </caption>
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Feature</th>
              <th scope="col">Status</th>
              <th scope="col">Announced</th>
              <th scope="col">Official sources</th>
              <th scope="col">On this site</th>
            </tr>
          </thead>
          <tbody>
            {announcements.map((row) => {
              const anchor = announcementAnchor(row);
              const related = row.relatedPost ? titles.get(row.relatedPost) : undefined;
              return (
                <tr key={anchor} id={anchor}>
                  <td>{row.product}</td>
                  <th scope="row">
                    {row.feature}{" "}
                    <a href={`#${anchor}`} className="row-anchor" aria-label={`Link to ${row.feature}`}>
                      #
                    </a>
                  </th>
                  <td>
                    <span className={row.status === "GA" ? "tag tag-seal" : "tag"}>
                      {row.status === "GA" ? "GA" : "Preview"}
                    </span>
                    {row.note ? <span className="t-meta mt-1 block">{row.note}</span> : null}
                    {row.lastVerified ? (
                      <span className="t-meta mt-1 block">
                        Checked{" "}
                        <time dateTime={row.lastVerified} className="whitespace-nowrap">
                          {formatPostDate(`${row.lastVerified}T00:00:00Z`)}
                        </time>
                      </span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap">
                    <time dateTime={row.announced}>{formatPostDate(`${row.announced}T00:00:00Z`)}</time>
                  </td>
                  <td>
                    <ul className="grid gap-1">
                      {row.sources.map((source) => (
                        <li key={source.url}>
                          <a href={source.url} className="link">
                            {source.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>
                    {related && row.relatedPost ? (
                      <Link href={`/blog/${row.relatedPost}`} className="link">
                        {related}
                      </Link>
                    ) : (
                      <span className="text-ink-muted">
                        <span aria-hidden="true">–</span>
                        <span className="sr-only">None yet</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
