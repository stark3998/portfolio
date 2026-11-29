import Link from "next/link";
import { PostCard } from "./PostCard";
import { SectionHead } from "./SectionHead";
import { TopicCards } from "./TopicCards";
import type { PostSummary } from "@/lib/post-display";
import type { TopicId } from "@/lib/topics";
import { RSS_PATH } from "@/lib/profile";

/**
 * "Writing" on the home page: the newest post leads and the next ones follow, then the topic hubs.
 * A lead with a hero image sits beside the others, its image taking up the height they add; a lead
 * without one (text only, which would stretch into a tall empty card) runs across the top, with the
 * others in a row under it.
 */
export default function LatestWriting({
  posts,
  topicCounts,
}: {
  posts: PostSummary[];
  topicCounts: Record<TopicId | "ignite-2026", number> | null;
}) {
  const [lead, ...rest] = posts;

  return (
    <section id="writing" aria-labelledby="writing-title" data-track-section="Writing" className="page-container section">
      <SectionHead
        id="writing-title"
        title="Writing"
        intro="On Microsoft AI, security and Entra identity, including what shipped at Ignite 2026."
        aside={
          <>
            <Link href="/blog" className="link-seal">
              All writing
            </Link>
            <a href={RSS_PATH} className="link-seal">
              RSS feed
            </a>
          </>
        }
      />

      {!lead ? (
        <p className="mt-10 text-ink-muted">
          New articles are on the way. Until then, start with{" "}
          <Link href="/work" className="link text-ink">
            the projects
          </Link>
          .
        </p>
      ) : lead.heroImage ? (
        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          <div className={rest.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
            <PostCard post={lead} variant="feature" />
          </div>
          {rest.length > 0 ? (
            <div className="grid content-start gap-5 lg:col-span-5">
              {rest.map((post) => (
                <PostCard key={post.slug} post={post} />
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-10 grid gap-5">
          <PostCard post={lead} variant="feature" />
          {rest.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-3">
              {rest.map((post) => (
                <PostCard key={post.slug} post={post} />
              ))}
            </div>
          ) : null}
        </div>
      )}

      {topicCounts ? (
        <div className="mt-14">
          <h3 className="t-h4 text-ink-muted">Browse by topic</h3>
          <div className="mt-4">
            <TopicCards counts={topicCounts} headingLevel={4} />
          </div>
        </div>
      ) : null}
    </section>
  );
}
