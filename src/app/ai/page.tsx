import type { Metadata } from "next";
import Link from "next/link";
import { getAIItems } from "@/lib/content";
import { PageTransition } from "@/components/PageTransition";
import { PostList, type ListEntry } from "@/components/PostList";
import { getAllPosts } from "@/lib/blog";
import { toPostSummary } from "@/lib/post-display";
import { JsonLd } from "@/components/JsonLd";
import { getBreadcrumbSchema, getCollectionPageSchema } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/profile";

const DESCRIPTION =
  "Interactive AI artifacts by Jatin Madan (dashboards, prototypes and cited threat research) alongside writing on agentic systems, enterprise AI security and Microsoft AI platforms.";

/** Lists posts from Cosmos DB: rendered on request (the blog cache keeps it cheap). */
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "AI artifacts and writing",
  description: DESCRIPTION,
  path: "/ai",
});

export default async function AIPage() {
  const [items, posts] = await Promise.all([getAIItems(), getAllPosts()]);
  const bySlug = new Map(posts.map((post) => [post.slug, post]));
  const entries: ListEntry[] = items.map((item) => {
    const post = item.type === "article" ? bySlug.get(item.slug) : undefined;
    return post ? { kind: "post", post: toPostSummary(post) } : { kind: "artifact", item };
  });

  const collectionSchema = getCollectionPageSchema(
    SITE_URL,
    "/ai",
    "AI artifacts and writing",
    DESCRIPTION,
    items.map((item) => ({
      title: item.title,
      url: item.type === "artifact" ? `${SITE_URL}/ai/${item.slug}` : `${SITE_URL}/blog/${item.slug}`,
    })),
  );

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: "AI", url: `${SITE_URL}/ai` },
  ]);

  return (
    <PageTransition>
    <div className="page-container pb-24 pt-12 sm:pt-16 lg:pt-20">
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />

      <header className="max-w-3xl">
        <h1 className="t-h1">AI artifacts and writing</h1>
        <p className="t-lede mt-6 max-w-[40ch] text-ink-muted">
          Interactive artifacts I build for clients (dashboards, prototypes and tools) alongside writing on agentic
          systems, enterprise AI security and Microsoft AI platforms.
        </p>
        <p className="t-small mt-5 text-ink-muted">
          Start with{" "}
          <Link href="/frontier-threat-defense" className="link text-ink">
            Frontier Threat Defense
          </Link>
          , the narrative that ties the two threat-defense documents below together.
        </p>
      </header>

      <div className="mt-10 max-w-5xl">
        <PostList entries={entries} headingLevel={2} emptyMessage="No AI artifacts are published yet." />
      </div>
    </div>
    </PageTransition>
  );
}
