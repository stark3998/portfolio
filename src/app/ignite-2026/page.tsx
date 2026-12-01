import type { Metadata } from "next";
import Link from "next/link";
import { CommunityList } from "@/components/CommunityList";
import { IgniteTracker } from "@/components/IgniteTracker";
import { JsonLd } from "@/components/JsonLd";
import { PageTransition } from "@/components/PageTransition";
import { PostCard } from "@/components/PostCard";
import { PostList, postEntries } from "@/components/PostList";
import { TopicNav } from "@/components/TopicNav";
import { getAllPosts } from "@/lib/blog";
import { communityIn } from "@/lib/community";
import { writingCounts } from "@/lib/content";
import { IGNITE_2026_ANNOUNCEMENTS, announcementAnchor, igniteHubUpdated } from "@/lib/ignite2026";
import { formatPostDate, toPostSummary } from "@/lib/post-display";
import { RSS_PATH, SITE_URL } from "@/lib/profile";
import { pageMetadata } from "@/lib/seo";
import { getCollectionPageSchema } from "@/lib/structuredData";
import { IGNITE_PATH, groupByTopic, isIgnite2026 } from "@/lib/topics";

// A tracker only once it tracks something: until the announcement rows are in, the page is coverage.
const TITLE =
  IGNITE_2026_ANNOUNCEMENTS.length > 0 ? "Microsoft Ignite 2026 announcements tracker" : "Microsoft Ignite 2026 coverage";
const DESCRIPTION =
  IGNITE_2026_ANNOUNCEMENTS.length > 0
    ? "Microsoft Ignite 2026 announcements for AI agents, security and identity: GA or preview, the day announced and Microsoft's own sources, with in-depth articles."
    : "Articles on Microsoft Ignite 2026, grouped by topic: AI agents on Foundry and Agent 365, Entra Agent ID, and sovereign cloud and governance.";
const BOOK_OF_NEWS = "https://news.microsoft.com/events/ignite/2026/book-of-news/";

/**
 * The Microsoft Ignite 2026 hub: the newest article on the event as the lead (as the topic hubs
 * have), the announcement tracker (src/lib/ignite2026.ts) once it has rows, every other rendered
 * post whose title says "Ignite 2026" or whose tags mark Ignite (src/lib/topics.ts isIgnite2026),
 * grouped by topic, and the community's recaps. Rendered on request.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: IGNITE_PATH,
  keywords: ["Microsoft Ignite 2026", "Ignite 2026", "Microsoft Entra Agent ID", "Microsoft Foundry", "Agent 365"],
});

export default async function Ignite2026Page() {
  const all = await getAllPosts();
  const posts = all.filter(isIgnite2026);
  // The newest leads, as on the topic hubs; the groups list the rest.
  const [lead, ...others] = posts;
  const groups = groupByTopic(others);
  const counts = writingCounts(all);
  const community = communityIn("ignite");
  const tracked = IGNITE_2026_ANNOUNCEMENTS.length > 0;
  // One date for the hub, its newest post's change or the tracker's: shown as "Updated" and given
  // as dateModified, as the sitemap and the home page's "Now tracking" give it.
  const updated = igniteHubUpdated(all);

  const collectionSchema = getCollectionPageSchema(
    SITE_URL,
    IGNITE_PATH,
    TITLE,
    DESCRIPTION,
    // The tracker's rows first (each has its own anchor, the page's most citable part), then the posts.
    [
      ...IGNITE_2026_ANNOUNCEMENTS.map((row) => ({
        title: `${row.product}: ${row.feature}`,
        url: `${SITE_URL}${IGNITE_PATH}#${announcementAnchor(row)}`,
      })),
      ...posts.map((post) => ({ title: post.title, url: `${SITE_URL}/blog/${post.slug}` })),
    ],
    "Microsoft Ignite 2026",
    updated,
  );

  return (
    <PageTransition>
      <JsonLd data={collectionSchema} />
      <div className="page-container pb-24 pt-12 sm:pt-16 lg:pt-20">
        <header className="max-w-3xl">
          <h1 className="t-h1">Microsoft Ignite 2026</h1>
          <p className="t-lede mt-5 text-ink-muted">
            What Microsoft announced at Ignite 2026 and how to put it to work: identity for AI agents, Microsoft
            Foundry and Agent 365, and sovereign cloud and governance.{" "}
            {tracked
              ? "The tracker lists each announcement with its status and Microsoft's sources, and every article on the event follows, grouped by topic."
              : "Every article on the event is here, grouped by topic."}
          </p>
          <p className="t-meta mt-4">
            {posts.length} {posts.length === 1 ? "article" : "articles"} so far
            {updated ? (
              <>
                , updated <time dateTime={updated.toISOString()}>{formatPostDate(updated.toISOString(), "long")}</time>
              </>
            ) : null}
            . Microsoft&apos;s own summary is the{" "}
            <a href={BOOK_OF_NEWS} className="link inline-flex items-center text-ink">
              Ignite 2026 Book of News
            </a>
            ; new articles arrive in the{" "}
            <a href={RSS_PATH} className="link text-ink">
              RSS feed
            </a>
            .
          </p>
        </header>

        <TopicNav current="ignite-2026" counts={counts} className="mt-10" />

        {lead ? (
          <div className="mt-10">
            <PostCard post={toPostSummary(lead)} variant="feature" layout="split" headingLevel={2} imagePriority />
          </div>
        ) : null}

        <IgniteTracker announcements={IGNITE_2026_ANNOUNCEMENTS} posts={all} />

        {!lead ? (
          <p className="mt-10 max-w-2xl text-ink-muted">
            No Ignite 2026 articles yet. Start with{" "}
            <Link href="/blog" className="link text-ink">
              all the writing
            </Link>
            .
          </p>
        ) : (
          <div className={`grid gap-14 ${tracked ? "mt-20" : "mt-16"}`}>
            {groups.map((group) => {
              const id = group.topic ? `ignite-${group.topic.id}` : "ignite-more";
              return (
                <section key={id} aria-labelledby={`${id}-title`}>
                  <div className="flex max-w-5xl flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                    <h2 id={`${id}-title`} className="t-h3">
                      {group.topic ? group.topic.name : "More from Ignite"}
                    </h2>
                    {group.topic ? (
                      <Link href={`/topics/${group.topic.id}`} className="link-seal t-ui">
                        More on {group.topic.noun}
                      </Link>
                    ) : null}
                  </div>
                  <div className="mt-4 max-w-5xl">
                    <PostList entries={postEntries(group.posts.map(toPostSummary))} headingLevel={3} showTopic={false} />
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {community.length > 0 ? (
          <section aria-labelledby="community-title" className="mt-20">
            <div className="flex max-w-5xl flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h2 id="community-title" className="t-h2">
                From the community
              </h2>
              <Link href="/about#community" className="link-seal t-ui">
                Everyone I learn from
              </Link>
            </div>
            <p className="mt-3 max-w-2xl text-ink-muted">Other recaps of Ignite 2026, from the people who made them.</p>
            <div className="mt-6 max-w-5xl">
              <CommunityList resources={community} />
            </div>
          </section>
        ) : null}
      </div>
    </PageTransition>
  );
}
