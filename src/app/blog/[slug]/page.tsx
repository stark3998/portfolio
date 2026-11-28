import { getAllPosts, getPostBySlug, getRedirect } from "@/lib/blog";
import type { BlogPost } from "@/lib/blog";
import { publishedMarker } from "@/lib/published-marker";
import { notFound, permanentRedirect } from "next/navigation";
import Image from "next/image";
import type { Metadata } from "next";
import { getArticleSchema, getBreadcrumbSchema } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { displayHero, formatPostDate, relatedPosts, wrapTables } from "@/lib/post-display";
import { PERSON_NAME, SITE_URL } from "@/lib/profile";
import { JsonLd } from "@/components/JsonLd";
import Breadcrumbs from "@/components/Breadcrumbs";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ShareButtons } from "@/components/ShareButtons";
import { TableOfContents } from "@/components/TableOfContents";
import { AuthorBox } from "@/components/AuthorBox";
import { RelatedPosts } from "@/components/RelatedPosts";
import Link from "next/link";
import "./pygments.css";

/**
 * Rendered on every request from the blog cache (60 s, invalidated by POST /_bw/revalidate), so a
 * publish shows at once and nothing stale is kept. Posts render; a renamed post's old slug is a
 * permanent redirect (308) to the new one; anything else is a 404.
 */
export const dynamic = "force-dynamic";

function absoluteUrl(url: string): string {
  return url.startsWith("/") ? `${SITE_URL}${url}` : url;
}

/** The post's own 1200x630 PNG when it has one, else the site's default PNG. */
function openGraphImage(post: BlogPost) {
  if (post.ogImage) {
    return { url: absoluteUrl(post.ogImage.url), width: post.ogImage.width, height: post.ogImage.height };
  }
  return { url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 };
}

/** A renamed post's old slug: a real HTTP permanent redirect to the new URL. */
async function redirectIfRenamed(slug: string): Promise<void> {
  const redirect = await getRedirect(slug);
  if (redirect) permanentRedirect(`/blog/${redirect.redirectTo}`);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  await redirectIfRenamed(slug);

  const post = await getPostBySlug(slug);
  if (!post) return { title: "Article not found", robots: { index: false, follow: true } };

  return {
    ...pageMetadata({
      title: post.seo?.metaTitle ?? post.title,
      description: post.seo?.metaDescription ?? post.excerpt,
      path: `/blog/${slug}`,
      canonical: post.canonicalUrl,
      keywords: post.tags,
      article: { publishedTime: post.publishedAt, modifiedTime: post.updatedAt, tags: post.tags },
      image: { ...openGraphImage(post), alt: post.title },
    }),
    // <meta name="bw-updated-at">: Blog Writer's publish job polls for it. Keep it exactly as is.
    other: publishedMarker(post),
  };
}

/** Updated more than a day after it was published: worth saying. */
function wasUpdated(post: BlogPost): boolean {
  return Boolean(post.updatedAt && Date.parse(post.updatedAt) - Date.parse(post.publishedAt) > 24 * 60 * 60 * 1000);
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await redirectIfRenamed(slug);

  const post = await getPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const postUrl = `${SITE_URL}/blog/${slug}`;
  const hero = displayHero(post);
  // Related by tags and pillar; topped up with the newest other posts so readers always get a next step.
  const allPosts = await getAllPosts();
  const related = relatedPosts(post, allPosts, 3);
  const nextReads = [
    ...related,
    ...allPosts.filter((other) => other.slug !== post.slug && !related.includes(other)).slice(0, 3 - related.length),
  ];

  const articleSchema = getArticleSchema({
    baseUrl: SITE_URL,
    slug,
    title: post.title,
    description: post.seo?.metaDescription || post.excerpt || "Read the full article",
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    imageUrl: openGraphImage(post).url,
    keywords: post.tags,
    wordCount: post.wordCount,
    section: post.category,
    canonicalUrl: post.canonicalUrl,
    citations: post.citations,
  });

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Writing", url: `${SITE_URL}/blog` },
    { name: post.title, url: postUrl },
  ]);

  return (
    <>
      <ReadingProgress />
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      <article className="page-container pb-24 pt-8 sm:pt-10">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Writing", href: "/blog" }, { name: post.title }]} />

        <header className="mt-8 max-w-[52rem] sm:mt-10">
          {post.category || post.series ? (
            <p className="t-label flex flex-wrap gap-x-4 gap-y-1">
              {post.category ? <span className="font-semibold text-seal">{post.category}</span> : null}
              {post.series ? (
                <span>
                  {post.series.title}, part {post.series.part}
                  {post.series.total ? ` of ${post.series.total}` : ""}
                </span>
              ) : null}
            </p>
          ) : null}
          <h1 className="t-h1 mt-3 text-[clamp(1.75rem,1.3rem+2.4vw,3.25rem)]">{post.title}</h1>
          {post.excerpt ? <p className="t-lede mt-5 text-ink-muted">{post.excerpt}</p> : null}
          <p className="t-meta mt-6 flex flex-wrap gap-x-5 gap-y-1">
            <span>
              By{" "}
              <Link href="/" className="link font-semibold text-ink">
                {PERSON_NAME}
              </Link>
            </span>
            <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, "long")}</time>
            {wasUpdated(post) && post.updatedAt ? (
              <span>
                Updated <time dateTime={post.updatedAt}>{formatPostDate(post.updatedAt, "long")}</time>
              </span>
            ) : null}
            {post.readingTimeMinutes ? <span>{post.readingTimeMinutes} min read</span> : null}
          </p>
        </header>

        {hero ? (
          <figure className="mt-10 max-w-[64rem]">
            <Image
              src={hero.url}
              alt={hero.alt}
              width={hero.width}
              height={hero.height}
              preload
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1100px) 64rem, 100vw"
              className="h-auto w-full rounded-[var(--radius-lg)] border border-rule"
            />
          </figure>
        ) : null}

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0">
            {post.toc.length > 0 ? (
              <details className="disclosure surface mb-10 px-5 py-3 lg:hidden">
                <summary>On this page</summary>
                <ol className="mb-2 mt-2 grid gap-1">
                  {post.toc.map((item) => (
                    <li key={item.id} className={item.level === 3 ? "pl-4" : undefined}>
                      <a href={`#${item.id}`} className="link-quiet t-ui inline-block py-1 text-ink">
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </details>
            ) : null}

            {/* Sanitized when loaded, with the shared sanitizer profile (src/lib/sanitize.ts). */}
            <div className="blog-content" dangerouslySetInnerHTML={{ __html: wrapTables(post.htmlContent) }} />

            {post.corrections.length > 0 ? (
              <section
                aria-labelledby="corrections-title"
                className="mt-12 max-w-[42.5rem] rounded-[var(--radius-lg)] border border-caution/40 bg-caution-wash p-6"
              >
                <h2 id="corrections-title" className="t-h4">
                  Corrections
                </h2>
                <ul className="t-small mt-3 grid gap-2">
                  {post.corrections.map((correction, index) => (
                    <li key={`${correction.date}-${index}`}>
                      <time dateTime={correction.date} className="font-semibold">
                        {formatPostDate(correction.date, "long")}
                      </time>
                      : {correction.note}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <div className="mt-12 grid max-w-[42.5rem] gap-8">
              <div className="border-t border-rule pt-6">
                <ShareButtons title={post.title} url={post.canonicalUrl ?? postUrl} />
              </div>
              <AuthorBox />
            </div>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-[calc(var(--header-h)_+_2rem)]">
              <TableOfContents items={post.toc} />
            </div>
          </aside>
        </div>

        {nextReads.length > 0 ? (
          <div className="mt-20">
            <RelatedPosts posts={nextReads} title={related.length > 0 ? "Related writing" : "More writing"} />
          </div>
        ) : null}
      </article>
    </>
  );
}
