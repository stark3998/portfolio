import { getAllPosts, getPostBySlug, getRedirect } from "@/lib/blog";
import type { BlogPost } from "@/lib/blog";
import { publishedMarker } from "@/lib/published-marker";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { preload } from "react-dom";
import { getArticleSchema, getBreadcrumbSchema } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import {
  displayHero,
  formatPostDate,
  relatedPosts,
  seriesParts,
  sourceHost,
  srcSetOf,
  toPostSummary,
  prepareScrollers,
  wasUpdated,
} from "@/lib/post-display";
import { prepareArticleHtml } from "@/lib/article-html";
import { EDITORIAL_PATH, meetsEditorialStandards, reportErrorHref } from "@/lib/editorial";
import { referencesSection, type ArticleParts } from "@/lib/references";
import { IGNITE_PATH, isIgnite2026, primaryTopic } from "@/lib/topics";
import { PERSON_NAME, SITE_URL } from "@/lib/profile";
import { JsonLd } from "@/components/JsonLd";
import Breadcrumbs from "@/components/Breadcrumbs";
import { Morph } from "@/components/Morph";
import { PageTransition } from "@/components/PageTransition";
import { PostImage } from "@/components/PostImage";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ReferencesList } from "@/components/ReferencesList";
import { SeriesNav } from "@/components/SeriesNav";
import { ShareButtons } from "@/components/ShareButtons";
import { TableOfContents } from "@/components/TableOfContents";
import { AuthorBox } from "@/components/AuthorBox";
import { RelatedPosts } from "@/components/RelatedPosts";
import Link from "next/link";
import "./pygments.css";

/**
 * Rendered on every request from the blog cache (60 s, invalidated by POST /_bw/revalidate), so a
 * publish shows at once and nothing stale is kept. Posts render; a renamed post's old slug is a
 * permanent redirect (308) to the new one; anything else is a 404. A post taken down never reaches
 * this page: src/proxy.ts answers 410 Gone for it.
 */
export const dynamic = "force-dynamic";

/** The hero's rendered width: the page's measure on wide screens, the screen below. */
const HERO_SIZES = "(min-width: 1200px) 68rem, 100vw";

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

/**
 * The article HTML without its footnotes (with row headers, lazy images with their srcsets, wide
 * diagrams, tables and code blocks in named regions that scroll, checklist boxes, and citation
 * markers numbered like the references: src/lib/article-html.ts) and the footnotes as references.
 * Parsed once per loaded version of a post: the blog cache keeps a post's object until the document
 * changes. If that pass fails, the sanitized HTML is shown with its tables and code in numbered
 * regions (prepareScrollers).
 */
const articleParts = new WeakMap<BlogPost, ArticleParts>();
function partsOf(post: BlogPost): ArticleParts {
  let parts = articleParts.get(post);
  if (!parts) {
    try {
      parts = prepareArticleHtml(post.htmlContent, { imageVariants: post.imageVariants });
    } catch (error) {
      console.error(`[blog] references of ${post.slug}: ${error instanceof Error ? error.message : String(error)}`);
      parts = { body: prepareScrollers(post.htmlContent), references: [] };
    }
    articleParts.set(post, parts);
  }
  return parts;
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

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await redirectIfRenamed(slug);

  const post = await getPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const postUrl = `${SITE_URL}/blog/${slug}`;
  const hero = displayHero(post);
  const heroVariants = hero ? post.imageVariants?.get(hero.url) : undefined;
  if (hero) {
    // The page's largest paint: fetch the file the browser will pick from the hero's srcset first.
    const imageSrcSet = srcSetOf(heroVariants);
    preload(hero.url, { as: "image", fetchPriority: "high", ...(imageSrcSet ? { imageSrcSet, imageSizes: HERO_SIZES } : {}) });
  }
  const topic = primaryTopic(post);
  const { body, references } = partsOf(post);
  const learnSources = references.filter((reference) => reference.learn).length;
  const standard = meetsEditorialStandards(post);
  // A post from the earlier pipeline is an AI-drafted summary, often of someone else's post: the
  // byline says so, and names the source.
  const summarized = standard ? undefined : sourceHost(post.sourceUrl);
  // The footnotes: "References" (#references), last in the table of contents; "Sources cited"
  // (#sources) when the article ends with a "References" heading of its own, as most do, and then the
  // table of contents lists only that heading.
  const cited = referencesSection(post.toc, references.length);
  const toc = cited.toc;

  const allPosts = await getAllPosts();
  const parts = post.series ? seriesParts(post, allPosts) : [];
  // Related by tags and pillar, topped up with the newest other posts so readers always get a next
  // step. Parts of the series are listed by the series navigation instead (once per page).
  const candidates = allPosts.filter((other) => !parts.some((part) => part.slug === other.slug));
  const related = relatedPosts(post, candidates, 3);
  const nextReads = [
    ...related,
    ...candidates.filter((other) => other.slug !== post.slug && !related.includes(other)).slice(0, 3 - related.length),
  ];

  const articleSchema = getArticleSchema({
    baseUrl: SITE_URL,
    slug,
    title: post.title,
    description: post.seo?.metaDescription || post.excerpt || "Read the full article",
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    imageUrl: openGraphImage(post).url,
    hero,
    heroCrops: hero ? post.heroCrops : undefined,
    keywords: post.tags,
    wordCount: post.wordCount,
    section: post.category,
    canonicalUrl: post.canonicalUrl,
    citations: post.citations,
    corrections: post.corrections,
    hubPath: topic ? `/topics/${topic.id}` : undefined,
  });

  const crumbs = [
    { name: "Home", url: `${SITE_URL}/`, href: "/" },
    { name: "Writing", url: `${SITE_URL}/blog`, href: "/blog" },
    ...(topic ? [{ name: topic.name, url: `${SITE_URL}/topics/${topic.id}`, href: `/topics/${topic.id}` }] : []),
  ];
  const breadcrumbSchema = getBreadcrumbSchema([...crumbs, { name: post.title, url: postUrl }]);
  // An Ignite 2026 post is also reached through the Ignite hub, which sits under Writing like the
  // topic hubs: a second trail (Google reads several).
  const igniteBreadcrumbSchema = isIgnite2026(post)
    ? getBreadcrumbSchema([
        { name: "Home", url: `${SITE_URL}/` },
        { name: "Writing", url: `${SITE_URL}/blog` },
        { name: "Ignite 2026", url: `${SITE_URL}${IGNITE_PATH}` },
        { name: post.title, url: postUrl },
      ])
    : null;

  return (
    <>
      <ReadingProgress />
      <PageTransition>
        <JsonLd data={articleSchema} />
        <JsonLd data={breadcrumbSchema} />
        {igniteBreadcrumbSchema ? <JsonLd data={igniteBreadcrumbSchema} /> : null}

        <article className="page-container pb-24 pt-8 sm:pt-10">
          <Breadcrumbs items={[...crumbs.map(({ name, href }) => ({ name, href })), { name: post.title }]} />

          <header className="mt-10 max-w-[52rem] sm:mt-14">
            {topic || post.series ? (
              <p className="t-meta flex flex-wrap items-center gap-x-4 gap-y-2">
                {topic ? (
                  <Link href={`/topics/${topic.id}`} className="tag tag-seal hover:underline">
                    {topic.name}
                  </Link>
                ) : null}
                {post.series ? (
                  <a href="#series" className="link-quiet">
                    {`Part ${post.series.part}${post.series.total ? ` of ${post.series.total}` : ""} in ${post.series.title}`}
                  </a>
                ) : null}
              </p>
            ) : null}
            <Morph kind="post" part="title" id={post.slug}>
              <h1 className="t-h1 mt-4">
                {post.title}
              </h1>
            </Morph>
            <p className="t-meta mt-6 flex flex-wrap gap-x-5 gap-y-1">
              {standard ? (
                <span>
                  By{" "}
                  <Link href="/about" className="link font-semibold text-ink">
                    {PERSON_NAME}
                  </Link>
                </span>
              ) : (
                <span>
                  AI-drafted summary
                  {summarized ? (
                    <>
                      {" "}
                      of{" "}
                      <a href={post.sourceUrl} className="link text-ink">
                        {summarized}
                      </a>
                    </>
                  ) : null}
                  , published by{" "}
                  <Link href="/about" className="link font-semibold text-ink">
                    {PERSON_NAME}
                  </Link>
                </span>
              )}
              <span>
                Published <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, "long")}</time>
              </span>
              {wasUpdated(post) && post.updatedAt ? (
                <span>
                  Updated <time dateTime={post.updatedAt}>{formatPostDate(post.updatedAt, "long")}</time>
                </span>
              ) : null}
              {post.readingTimeMinutes ? <span>{post.readingTimeMinutes} min read</span> : null}
            </p>
          </header>

          {post.excerpt ? (
            <section aria-labelledby="summary-title" className="summary-box mt-8 max-w-[46rem]">
              <h2 id="summary-title">In short</h2>
              <p className="summary-text">{post.excerpt}</p>
              {references.length > 0 ? (
                <p className="t-meta mt-3">
                  <a href={`#${cited.id}`} className="link text-ink">
                    {references.length} {references.length === 1 ? "source" : "sources"}
                  </a>
                  {learnSources > 0 ? `, ${learnSources} on Microsoft Learn` : null}
                </p>
              ) : null}
            </section>
          ) : null}

          {hero ? (
            <Morph kind="post" part="hero" id={post.slug}>
              <figure className="mt-10 overflow-hidden rounded-[var(--radius-xl)] border border-rule bg-mist">
                <PostImage
                  image={hero}
                  variants={heroVariants}
                  sizes={HERO_SIZES}
                  priority
                  className="aspect-[3/2] h-auto w-full object-cover"
                />
              </figure>
            </Morph>
          ) : null}

          <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_17rem]">
            <div className="min-w-0">
              {toc.length > 0 ? (
                <details className="disclosure surface mb-10 px-5 py-3 lg:hidden">
                  <summary>On this page</summary>
                  <ol className="mb-2 mt-2 grid gap-1">
                    {toc.map((item) => (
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
              <div className="blog-content" dangerouslySetInnerHTML={{ __html: body }} />

              <ReferencesList references={references} id={cited.id} title={cited.title} />

              {post.corrections.length > 0 ? (
                <section
                  aria-labelledby="corrections-title"
                  className="mt-12 max-w-[42rem] rounded-[var(--radius-lg)] border border-caution/40 bg-caution-wash p-6"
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

              {post.series ? <SeriesNav series={post.series} slug={post.slug} parts={parts} /> : null}

              <aside
                aria-labelledby="provenance-title"
                className="mt-12 max-w-[42rem] border-t border-rule pt-6 text-[0.9375rem] leading-[1.6]"
              >
                <h2 id="provenance-title" className="t-h4">
                  {standard ? "How this article was made" : "About this post"}
                </h2>
                {standard ? (
                  <p className="mt-2 text-ink-muted">
                    Researched and drafted by AI in Blog Writer, checked against the cited sources by automated checks,
                    then reviewed and approved by {PERSON_NAME}.
                  </p>
                ) : (
                  <p className="mt-2 text-ink-muted">
                    Drafted with AI by an earlier, more automated version of the publishing pipeline, before the
                    editorial standards, and it cites no sources: read it as a summary
                    {post.sourceUrl ? (
                      <>
                        {" "}
                        and check{" "}
                        <a href={post.sourceUrl} className="link text-ink">
                          the source it is based on
                        </a>
                      </>
                    ) : null}
                    .
                  </p>
                )}
                <p className="t-ui mt-3 flex flex-wrap gap-x-5 gap-y-1">
                  <Link href={EDITORIAL_PATH} className="link-seal">
                    Editorial standards
                  </Link>
                  <a href={reportErrorHref(post.title, post.canonicalUrl ?? postUrl)} className="link-seal">
                    Report an error
                  </a>
                </p>
              </aside>

              <div className="mt-10 grid max-w-[42rem] gap-8">
                <div className="border-t border-rule pt-6">
                  <ShareButtons title={post.title} url={post.canonicalUrl ?? postUrl} />
                </div>
                <AuthorBox role={standard ? "author" : "publisher"} />
              </div>
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-[calc(var(--header-h)_+_2rem)]">
                <TableOfContents items={toc} />
              </div>
            </aside>
          </div>

          {nextReads.length > 0 ? (
            <div className="mt-20">
              <RelatedPosts
                posts={nextReads.map(toPostSummary)}
                title={related.length > 0 ? "Related writing" : "More writing"}
              />
            </div>
          ) : null}
        </article>
      </PageTransition>
    </>
  );
}
