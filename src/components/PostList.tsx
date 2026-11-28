import Link from "next/link";
import { Morph } from "./Morph";
import { MorphLink } from "./MorphLink";
import type { ContentItemMeta } from "@/lib/content";
import { formatPostDate, type PostSummary } from "@/lib/post-display";
import { primaryTopic } from "@/lib/topics";
import { morphType } from "@/lib/transitions";

export type ListEntry = { kind: "post"; post: PostSummary } | { kind: "artifact"; item: ContentItemMeta };

function PostRow({ post, headingLevel, showTopic }: { post: PostSummary; headingLevel: 2 | 3; showTopic: boolean }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const topic = showTopic ? primaryTopic(post) : undefined;
  return (
    <article className="relative grid gap-2 py-7 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-8">
      <p className="t-meta flex flex-wrap gap-x-3 gap-y-0.5 sm:flex-col">
        <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
        {post.readingTimeMinutes ? <span>{post.readingTimeMinutes} min read</span> : null}
      </p>
      <div className="min-w-0">
        <Morph kind="post" part="title" id={post.slug}>
          <Heading className="t-h3">
            <MorphLink href={`/blog/${post.slug}`} morph={morphType("post", post.slug)} className="link-quiet card-link">
              {post.title}
            </MorphLink>
          </Heading>
        </Morph>
        {post.excerpt ? <p className="t-small mt-2 measure text-ink-muted">{post.excerpt}</p> : null}
        {topic ? (
          <p className="mt-3">
            <Link href={`/topics/${topic.id}`} className="above-card-link tag hover:text-ink">
              {topic.name}
            </Link>
          </p>
        ) : null}
      </div>
    </article>
  );
}

function ArtifactRow({ item, headingLevel }: { item: ContentItemMeta; headingLevel: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="relative grid gap-2 py-7 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-8">
      <p className="t-meta flex flex-wrap gap-x-3 gap-y-0.5 sm:flex-col">
        {item.publishedAt ? <time dateTime={item.publishedAt}>{formatPostDate(item.publishedAt)}</time> : null}
        <span className="font-medium text-ink">Interactive artifact</span>
      </p>
      <div className="min-w-0">
        <Heading className="t-h3">
          {/* Not prefetched as it scrolls in: an artifact page is heavy and few readers open one. */}
          <Link href={`/ai/${item.slug}`} prefetch={false} className="link-quiet card-link">
            {item.title}
          </Link>
        </Heading>
        {item.excerpt ? <p className="t-small mt-2 measure text-ink-muted">{item.excerpt}</p> : null}
      </div>
    </article>
  );
}

/**
 * Posts (and interactive artifacts) as a ruled list, newest first: date, title, excerpt, topic.
 * A post's title travels to the article header when it opens.
 */
export function PostList({
  entries,
  headingLevel = 2,
  showTopic = true,
  emptyMessage = "No articles are published yet.",
}: {
  entries: ListEntry[];
  headingLevel?: 2 | 3;
  showTopic?: boolean;
  emptyMessage?: string;
}) {
  if (entries.length === 0) return <p className="t-small mt-8 text-ink-muted">{emptyMessage}</p>;
  return (
    <ul className="ruled-list border-y border-rule">
      {entries.map((entry) => (
        <li key={entry.kind === "post" ? `post:${entry.post.slug}` : `artifact:${entry.item.slug}`}>
          {entry.kind === "post" ? (
            <PostRow post={entry.post} headingLevel={headingLevel} showTopic={showTopic} />
          ) : (
            <ArtifactRow item={entry.item} headingLevel={headingLevel} />
          )}
        </li>
      ))}
    </ul>
  );
}

/** Posts only. */
export function postEntries(posts: readonly PostSummary[]): ListEntry[] {
  return posts.map((post) => ({ kind: "post", post }));
}
