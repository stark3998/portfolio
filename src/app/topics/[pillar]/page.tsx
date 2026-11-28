import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import { CommunityList } from "@/components/CommunityList";
import { JsonLd } from "@/components/JsonLd";
import { PageTransition } from "@/components/PageTransition";
import { PostCard } from "@/components/PostCard";
import { PostList, postEntries } from "@/components/PostList";
import { TopicNav } from "@/components/TopicNav";
import { getAllPosts } from "@/lib/blog";
import { communityFor } from "@/lib/community";
import { writingCounts } from "@/lib/content";
import { toPostSummary } from "@/lib/post-display";
import { PERSON_NAME, RSS_PATH, SITE_URL } from "@/lib/profile";
import { pageMetadata } from "@/lib/seo";
import { getBreadcrumbSchema, getCollectionPageSchema } from "@/lib/structuredData";
import { isTopicId, postsInTopic, topic, topicFeedPath } from "@/lib/topics";
import { workItem } from "@/lib/work";

/**
 * A topic hub: every rendered post filed under the pillar (or tagged with one of its tags), the
 * work that belongs with it, and community resources on the topic. Rendered on request from the
 * blog cache; only the three pillars have hubs (anything else is a 404).
 */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ pillar: string }> }): Promise<Metadata> {
  const { pillar } = await params;
  if (!isTopicId(pillar)) return { title: "Topic not found", robots: { index: false, follow: true } };
  const hub = topic(pillar);
  // A hub with nothing in it is not worth indexing (a soft 404); the sitemap leaves it out too.
  const empty = postsInTopic(await getAllPosts(), hub.id).length === 0;
  return pageMetadata({
    title: hub.metaTitle,
    noindex: empty,
    description: `${hub.summary} Articles, apps and community picks.`,
    path: `/topics/${hub.id}`,
    keywords: [hub.name, ...hub.tags],
    feeds: [{ url: topicFeedPath(hub.id), title: `${PERSON_NAME}: ${hub.name} (RSS)` }],
  });
}

export default async function TopicPage({ params }: { params: Promise<{ pillar: string }> }) {
  const { pillar } = await params;
  if (!isTopicId(pillar)) notFound();
  const hub = topic(pillar);
  const all = await getAllPosts();
  const posts = postsInTopic(all, hub.id).map(toPostSummary);
  const [lead, ...rest] = posts;
  const community = communityFor(hub.id);
  const counts = writingCounts(all);
  const path = `/topics/${hub.id}`;

  const collectionSchema = getCollectionPageSchema(
    SITE_URL,
    path,
    hub.title,
    hub.summary,
    posts.map((post) => ({ title: post.title, url: `${SITE_URL}/blog/${post.slug}` })),
    hub.entity,
  );
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Writing", url: `${SITE_URL}/blog` },
    { name: hub.name, url: `${SITE_URL}${path}` },
  ]);

  return (
    <PageTransition>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />
      <div className="page-container pb-24 pt-8 sm:pt-10">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Writing", href: "/blog" }, { name: hub.name }]} />
        <header className="mt-10 max-w-3xl sm:mt-14">
          <h1 className="t-h1">{hub.title}</h1>
          <p className="t-lede mt-5 text-ink-muted">{hub.intro}</p>
          <p className="t-meta mt-4">
            {posts.length} {posts.length === 1 ? "article" : "articles"}. Follow new ones on {hub.noun} in{" "}
            <a href={topicFeedPath(hub.id)} className="link text-ink">
              this topic&apos;s RSS feed
            </a>
            , or everything in the{" "}
            <a href={RSS_PATH} className="link text-ink">
              feed of all writing
            </a>
            .
          </p>
        </header>

        <TopicNav current={hub.id} counts={counts} className="mt-10" />

        {lead ? (
          <div className="mt-10">
            <PostCard post={lead} variant="feature" layout="split" headingLevel={2} imagePriority />
          </div>
        ) : (
          <p className="mt-10 max-w-2xl text-ink-muted">
            Nothing on this topic yet. Start with{" "}
            <Link href="/blog" className="link text-ink">
              all the writing
            </Link>
            .
          </p>
        )}

        {rest.length > 0 ? (
          <section aria-labelledby="more-title" className="mt-16">
            <h2 id="more-title" className="t-h2">
              More articles
            </h2>
            <div className="mt-6 max-w-5xl">
              <PostList entries={postEntries(rest)} headingLevel={3} showTopic={false} />
            </div>
          </section>
        ) : null}

        {hub.work.length > 0 ? (
          <section aria-labelledby="built-title" className="mt-20">
            <h2 id="built-title" className="t-h2">
              Built on this
            </h2>
            <p className="mt-3 max-w-2xl text-ink-muted">Apps I built and run that put the topic into practice.</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {hub.work.map((id) => {
                const item = workItem(id);
                return (
                  <li key={id}>
                    <article className="post-card flex h-full flex-col p-5">
                      <h3 className="t-h4">
                        <Link href={`/work#${id}`} className="card-link card-title">
                          {item.name}
                        </Link>
                      </h3>
                      <p className="t-small mt-2 text-ink-muted">{item.tagline}</p>
                      <p className="t-meta mt-auto pt-4">{new URL(item.url).host}</p>
                    </article>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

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
            <p className="mt-3 max-w-2xl text-ink-muted">
              Write-ups, tools and newsletters on {hub.noun}, from the people who make them.
            </p>
            <div className="mt-6 max-w-5xl">
              <CommunityList resources={community} />
            </div>
          </section>
        ) : null}
      </div>
    </PageTransition>
  );
}
