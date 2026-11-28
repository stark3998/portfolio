import { getAllPosts, getPostBySlug, getRedirect, getRedirects } from "@/lib/blog";
import type { BlogPost } from "@/lib/blog";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { HiArrowLeft, HiOutlineCalendar, HiOutlineClock } from "react-icons/hi2";
import { Metadata } from "next";
import { getArticleSchema, getBreadcrumbSchema } from "@/lib/structuredData";
import { JsonLd } from "@/components/JsonLd";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ShareButtons } from "@/components/ShareButtons";
import { TableOfContents } from "@/components/TableOfContents";
import "./pygments.css";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://jatinmadan.com";

/** Only posts and redirect stubs from the build snapshot exist; anything else is a 404. */
export const dynamicParams = false;

/**
 * `output: "export"` rejects a dynamic route without params. With no posts at all (only possible
 * with ALLOW_POST_DROP=1) this placeholder renders the 404 page instead.
 */
const NO_POSTS_PLACEHOLDER = "__no-posts__";

export async function generateStaticParams() {
  const [posts, redirects] = await Promise.all([getAllPosts(), getRedirects()]);
  const params = [...posts, ...redirects].map(({ slug }) => ({ slug }));
  return params.length > 0 ? params : [{ slug: NO_POSTS_PLACEHOLDER }];
}

function absoluteUrl(url: string): string {
  return url.startsWith("/") ? `${baseUrl}${url}` : url;
}

/** The post's own 1200x630 PNG when it has one, else the site's default PNG. */
function openGraphImage(post: BlogPost) {
  if (post.ogImage) {
    return { url: absoluteUrl(post.ogImage.url), width: post.ogImage.width, height: post.ogImage.height };
  }
  return { url: `${baseUrl}/og-image.png`, width: 1200, height: 630 };
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const redirect = await getRedirect(slug);
  if (redirect) {
    return {
      title: "This article has moved",
      alternates: { canonical: `${baseUrl}/blog/${redirect.redirectTo}` },
      robots: { index: false, follow: true },
    };
  }

  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post Not Found" };

  const postUrl = `${baseUrl}/blog/${slug}`;
  const title = post.seo?.metaTitle ?? post.title;
  const description = post.seo?.metaDescription ?? post.excerpt;
  const image = openGraphImage(post);

  return {
    title: `${title} — Jatin Madan`,
    description,
    keywords: post.tags,
    alternates: {
      canonical: post.canonicalUrl ?? postUrl,
    },
    openGraph: {
      title,
      description,
      url: postUrl,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: ["Jatin Madan"],
      tags: post.tags,
      images: [{ ...image, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: "@jatinmadan",
      images: [image.url],
    },
  };
}

/** A renamed post: the old URL redirects to the new one (meta refresh plus rel=canonical). */
function RedirectStub({ to }: { to: string }) {
  return (
    <div className="min-h-screen pt-24 pb-16">
      {/* React hoists this into <head>. */}
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <div className="max-w-3xl mx-auto px-6 md:px-12 lg:px-20">
        <div className="glass-card p-8">
          <h1 className="font-heading font-bold text-2xl text-slate-dark">
            This article has moved
          </h1>
          <p className="mt-4 text-slate-mid leading-relaxed">
            It now lives at{" "}
            <Link href={to} className="text-azure underline underline-offset-4">
              {to}
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const redirect = await getRedirect(slug);
  if (redirect) {
    return <RedirectStub to={`/blog/${redirect.redirectTo}`} />;
  }

  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const articleSchema = getArticleSchema({
    baseUrl,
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
    { name: "Home", url: baseUrl },
    { name: "Blog", url: `${baseUrl}/blog` },
    { name: post.title, url: `${baseUrl}/blog/${slug}` },
  ]);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <ReadingProgress />
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      <div className="w-full px-6 md:px-10 lg:px-16 grid lg:grid-cols-[3fr_1fr] gap-10">
        {/* Main Article */}
        <article className="min-w-0">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-sm text-azure hover:text-azure-dark transition-colors mb-8"
          >
            <HiArrowLeft className="w-4 h-4" />
            Back to Blog
          </Link>

          <header className="mb-10">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className="flex items-center gap-1.5 text-sm text-slate-mid/60">
                <HiOutlineCalendar className="w-4 h-4" />
                <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              </span>
              {post.readingTimeMinutes ? (
                <span className="flex items-center gap-1.5 text-sm text-slate-mid/60">
                  <HiOutlineClock className="w-4 h-4" />
                  {post.readingTimeMinutes} min read
                </span>
              ) : null}
            </div>

            {post.series && (
              <p className="mb-3 text-sm font-medium text-azure">
                {post.series.title} · Part {post.series.part}
                {post.series.total ? ` of ${post.series.total}` : ""}
              </p>
            )}

            <h1 className="font-heading font-bold text-3xl md:text-4xl text-slate-dark leading-tight">
              {post.title}
            </h1>

            {/* Share Buttons */}
            <div className="mt-6 pt-6 border-t border-slate-200">
              <ShareButtons slug={slug} title={post.title} />
            </div>
          </header>

          {post.heroImage && (
            <Image
              src={post.heroImage.url}
              alt={post.heroImage.alt}
              width={post.heroImage.width}
              height={post.heroImage.height}
              priority
              className="mb-10 w-full h-auto rounded-2xl border border-slate-200"
            />
          )}

          {/* Sanitized at build time with the shared sanitizer profile (src/lib/sanitize.ts). */}
          <div
            className="blog-content prose max-w-none"
            dangerouslySetInnerHTML={{ __html: post.htmlContent }}
          />

          {post.corrections.length > 0 && (
            <section aria-label="Corrections" className="mt-12 p-6 rounded-lg bg-amber/10 border border-amber/30">
              <h2 className="font-heading font-semibold text-lg text-slate-dark mb-3">Corrections</h2>
              <ul className="space-y-2 text-sm text-slate-mid">
                {post.corrections.map((correction, index) => (
                  <li key={`${correction.date}-${index}`}>
                    <time dateTime={correction.date} className="font-medium text-slate-dark">
                      {formatDate(correction.date)}
                    </time>
                    : {correction.note}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        {/* Table of Contents Sidebar */}
        <aside className="hidden lg:block">
          <TableOfContents items={post.toc} />
        </aside>
      </div>
    </div>
  );
}
