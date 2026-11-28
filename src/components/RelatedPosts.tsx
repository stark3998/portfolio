import { PostCard } from "./PostCard";
import type { PostSummary } from "@/lib/post-display";

/** Up to three next reads under a post (related ones from src/lib/post-display.ts first). */
export function RelatedPosts({ posts, title = "Related writing" }: { posts: PostSummary[]; title?: string }) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="border-t border-rule pt-12">
      <h2 id="related-title" className="t-h2">
        {title}
      </h2>
      <ul className="mt-8 grid gap-5 md:grid-cols-3">
        {posts.map((post) => (
          <li key={post.slug}>
            <PostCard post={post} />
          </li>
        ))}
      </ul>
    </section>
  );
}
