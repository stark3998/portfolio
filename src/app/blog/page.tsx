import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { PageTransition } from "@/components/PageTransition";
import { PostCard } from "@/components/PostCard";
import { PostList, type ListEntry } from "@/components/PostList";
import { TopicNav } from "@/components/TopicNav";
import { getAllItems, writingCounts } from "@/lib/content";
import { getAllPosts } from "@/lib/blog";
import { toPostSummary } from "@/lib/post-display";
import { RSS_PATH, SITE_URL, socialProfile } from "@/lib/profile";
import { pageMetadata } from "@/lib/seo";
import { getBreadcrumbSchema, getCollectionPageSchema } from "@/lib/structuredData";

const TITLE = "Writing on AI security, identity and governance";
const DESCRIPTION =
  "Writing published by Jatin Madan on enterprise AI security, Microsoft Entra identity, AI agents and cloud governance, and Microsoft Ignite 2026.";

/** Lists posts from Cosmos DB: rendered on request (the blog cache keeps it cheap). */
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/blog" });

export default async function BlogPage() {
  const [items, posts] = await Promise.all([getAllItems(), getAllPosts()]);
  const bySlug = new Map(posts.map((post) => [post.slug, post]));
  const lead = posts[0];
  const entries: ListEntry[] = items
    .filter((item) => !(lead && item.type === "article" && item.slug === lead.slug))
    .map((item) => {
      const post = item.type === "article" ? bySlug.get(item.slug) : undefined;
      return post ? { kind: "post", post: toPostSummary(post) } : { kind: "artifact", item };
    });

  const counts = writingCounts(posts);
  const linkedin = socialProfile("linkedin");

  const collectionSchema = getCollectionPageSchema(
    SITE_URL,
    "/blog",
    TITLE,
    DESCRIPTION,
    items.map((item) => ({
      title: item.title,
      url: item.type === "artifact" ? `${SITE_URL}/ai/${item.slug}` : `${SITE_URL}/blog/${item.slug}`,
    })),
  );
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Writing", url: `${SITE_URL}/blog` },
  ]);

  return (
    <PageTransition>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />
      <div className="page-container pb-24 pt-12 sm:pt-16 lg:pt-20">
        <header className="max-w-3xl">
          <h1 className="t-h1">Writing</h1>
          <p className="t-lede mt-5 text-ink-muted">
            On Microsoft AI, security and Entra identity: AI agents, identity for people and agents, governance, and
            what shipped at Ignite 2026.
          </p>
          <p className="t-meta mt-4">
            {posts.length} {posts.length === 1 ? "article" : "articles"}
            {counts.all > posts.length
              ? ` and ${counts.all - posts.length} interactive ${counts.all - posts.length === 1 ? "artifact" : "artifacts"}`
              : ""}
            . Follow along with the{" "}
            <a href={RSS_PATH} className="link text-ink">
              RSS feed
            </a>{" "}
            or on{" "}
            <a href={linkedin.href} target="_blank" rel="me noopener noreferrer" className="link text-ink">
              LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
            .
          </p>
        </header>

        <TopicNav current="all" counts={counts} className="mt-10" />

        {lead ? (
          <section aria-labelledby="latest-title" className="mt-10">
            <h2 id="latest-title" className="sr-only">
              Latest article
            </h2>
            <div>
              <PostCard post={toPostSummary(lead)} variant="feature" layout="split" imagePriority />
            </div>
          </section>
        ) : null}

        <section aria-labelledby="all-title" className="mt-16 sm:mt-20">
          <h2 id="all-title" className="t-h2">
            Everything, newest first
          </h2>
          <div className="mt-6 max-w-5xl">
            <PostList entries={entries} headingLevel={3} />
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
