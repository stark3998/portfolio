import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getAllItems } from "@/lib/content";
import { getAllPosts } from "@/lib/blog";
import { ContentGrid } from "@/components/ContentGrid";
import { JsonLd } from "@/components/JsonLd";
import { getBreadcrumbSchema, getCollectionPageSchema } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { displayHero, formatPostDate } from "@/lib/post-display";
import { SITE_URL } from "@/lib/profile";

const TITLE = "Writing on AI security, identity and governance";
const DESCRIPTION =
  "Articles by Jatin Madan on enterprise AI security, Microsoft Entra identity, AI agents and cloud governance, plus interactive AI artifacts.";

/** Lists posts from Cosmos DB: rendered on request (the blog cache keeps it cheap). */
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/blog" });

export default async function BlogPage() {
  const [items, posts] = await Promise.all([getAllItems(), getAllPosts()]);
  const lead = posts[0];
  const hero = lead ? displayHero(lead) : undefined;
  const rest = lead ? items.filter((item) => !(item.type === "article" && item.slug === lead.slug)) : items;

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
    <div className="page-container pb-24 pt-12 sm:pt-16 lg:pt-20">
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />

      <header className="max-w-3xl">
        <h1 className="t-h1">Writing</h1>
        <p className="t-lede mt-6 max-w-[40ch]">
          On enterprise AI security, Microsoft Entra identity, AI agents and governance.
        </p>
        <p className="t-meta mt-4">
          {posts.length} {posts.length === 1 ? "article" : "articles"}. Follow along with the{" "}
          <a href="/blog/rss.xml" className="link text-ink">
            RSS feed
          </a>
          .
        </p>
      </header>

      {lead ? (
        <section aria-labelledby="latest-title" className="mt-12 border-t border-rule pt-10 sm:mt-16">
          <h2 id="latest-title" className="sr-only">
            Latest article
          </h2>
          {/* Text first: on phones the headline leads and the picture follows it; from lg the picture
              sits beside the text, where it is the largest paint, so it is fetched eagerly and early. */}
          <article className={`grid gap-8 ${hero ? "lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center" : ""}`}>
            <div className={hero ? undefined : "max-w-3xl"}>
              <p className="t-label flex flex-wrap gap-x-4">
                <span className="font-semibold text-seal">Latest</span>
                <time dateTime={lead.publishedAt}>{formatPostDate(lead.publishedAt, "long")}</time>
                {lead.readingTimeMinutes ? <span>{lead.readingTimeMinutes} min read</span> : null}
              </p>
              <h3 className="t-h2 mt-3 text-[clamp(1.625rem,1.3rem+1.4vw,2.375rem)]">
                <Link href={`/blog/${lead.slug}`} className="link-quiet">
                  {lead.title}
                </Link>
              </h3>
              <p className="mt-4 measure text-ink-muted">{lead.excerpt}</p>
              <Link href={`/blog/${lead.slug}`} className="link-seal t-ui mt-5 inline-block">
                Read the article
              </Link>
            </div>
            {hero ? (
              <Link href={`/blog/${lead.slug}`} tabIndex={-1} aria-hidden="true" className="block">
                <Image
                  src={hero.url}
                  alt={hero.alt}
                  width={hero.width}
                  height={hero.height}
                  loading="eager"
                  fetchPriority="high"
                  sizes="(min-width: 1024px) 34rem, 100vw"
                  className="h-auto w-full rounded-[var(--radius-lg)] border border-rule"
                />
              </Link>
            ) : null}
          </article>
        </section>
      ) : null}

      <section aria-labelledby="all-title" className="mt-16 sm:mt-20">
        <h2 id="all-title" className="t-h2">
          All writing
        </h2>
        <div className="max-w-5xl">
          <ContentGrid items={rest} headingLevel={3} emptyMessage="No articles are published yet." />
        </div>
      </section>
    </div>
  );
}
