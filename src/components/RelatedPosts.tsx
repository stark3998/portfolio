import Link from "next/link";
import type { BlogPostMeta } from "@/lib/blog-types";
import { formatPostDate } from "@/lib/post-display";

/** Up to three next reads under a post (related ones from src/lib/post-display.ts first). */
export function RelatedPosts({ posts, title = "Related writing" }: { posts: BlogPostMeta[]; title?: string }) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="border-t border-rule pt-12">
      <h2 id="related-title" className="t-h2">
        {title}
      </h2>
      <ul className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
        {posts.map((post) => (
          <li key={post.slug}>
            <article className="relative">
              <p className="t-meta">
                <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
                {post.category ? <span className="ml-3">{post.category}</span> : null}
              </p>
              <h3 className="t-h4 mt-2">
                <Link
                  href={`/blog/${post.slug}`}
                  className="link-quiet after:absolute after:inset-0 after:content-['']"
                >
                  {post.title}
                </Link>
              </h3>
              <p className="t-small mt-2 line-clamp-3 text-ink-muted">{post.excerpt}</p>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
