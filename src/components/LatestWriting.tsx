import Image from "next/image";
import Link from "next/link";
import Section from "./Section";

/** The fields the home page needs from a published post (a subset of BlogPostMeta). */
export interface LatestWritingPost {
  slug: string;
  title: string;
  excerpt: string;
  /** ISO 8601, e.g. 2026-11-20T15:00:00Z */
  publishedAt: string;
  readingTimeMinutes?: number;
  heroImage?: { url: string; alt: string; width: number; height: number };
  tags?: string[];
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function PostMeta({ post, stacked = false }: { post: LatestWritingPost; stacked?: boolean }) {
  return (
    <p className={`t-meta flex gap-x-4 ${stacked ? "flex-wrap sm:flex-col sm:gap-y-0.5" : "flex-wrap gap-y-1"}`}>
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      {post.readingTimeMinutes ? <span>{post.readingTimeMinutes} min read</span> : null}
    </p>
  );
}

function Tags({ tags }: { tags?: string[] }) {
  if (!tags?.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
      {tags.slice(0, 4).map((tag) => (
        <li key={tag} className="tag">
          {tag}
        </li>
      ))}
    </ul>
  );
}

/**
 * "Latest writing" on the home page: the newest post leads (with its hero
 * image when it has one), the next ones follow as a list. Takes the posts as
 * props so the page decides where they come from.
 */
export default function LatestWriting({
  posts,
  limit = 3,
  rule = true,
}: {
  posts: LatestWritingPost[];
  limit?: number;
  /** Hairline above the section; off when it follows a full-bleed band. */
  rule?: boolean;
}) {
  const [lead, ...rest] = posts.slice(0, limit);

  return (
    <Section
      id="writing"
      rule={rule}
      title="Latest writing"
      intro="Articles on securing AI agents, identity and cloud platforms."
      headExtra={
        <Link href="/blog" className="link-seal t-ui">
          All writing
        </Link>
      }
    >
      {!lead ? (
        <p className="t-small text-ink-muted">
          New articles are on the way. Until then, start with{" "}
          <Link href="/frontier-threat-defense" className="link text-ink">
            Frontier Threat Defense
          </Link>
          .
        </p>
      ) : (
        <div>
          <article
            className={`grid gap-6 ${lead.heroImage ? "md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start" : ""}`}
          >
            {lead.heroImage ? (
              <Link href={`/blog/${lead.slug}`} tabIndex={-1} aria-hidden="true" className="block md:order-2">
                <Image
                  src={lead.heroImage.url}
                  alt={lead.heroImage.alt}
                  width={lead.heroImage.width}
                  height={lead.heroImage.height}
                  sizes="(min-width: 1024px) 30rem, (min-width: 768px) 45vw, 100vw"
                  unoptimized={/^https?:/.test(lead.heroImage.url)}
                  className="h-auto w-full rounded-[var(--radius-lg)] border border-rule"
                />
              </Link>
            ) : null}
            <div className="md:order-1">
              <PostMeta post={lead} />
              <h3 className="t-h3 mt-2 text-[1.5rem] leading-[1.2] sm:text-[1.75rem]">
                <Link href={`/blog/${lead.slug}`} className="link-quiet">
                  {lead.title}
                </Link>
              </h3>
              <p className="mt-3 text-ink-muted">{lead.excerpt}</p>
              <Tags tags={lead.tags} />
            </div>
          </article>

          {rest.length > 0 ? (
            <ul className="mt-10 border-t border-rule">
              {rest.map((post) => (
                <li key={post.slug} className="border-b border-rule py-6">
                  <article className="grid gap-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
                    <PostMeta post={post} stacked />
                    <div>
                      <h3 className="t-h3">
                        <Link href={`/blog/${post.slug}`} className="link-quiet">
                          {post.title}
                        </Link>
                      </h3>
                      <p className="t-small mt-2 text-ink-muted">{post.excerpt}</p>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </Section>
  );
}
