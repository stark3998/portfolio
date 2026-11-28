import { getBlogData } from "@/lib/blog";
import { getRepoArtifacts } from "@/lib/content";
import { FEED_IMAGE, FEED_ITEMS, lastChanged, postFeedItem, renderRss, rssResponse, type FeedItem } from "@/lib/feed";
import { PERSON_NAME, SITE_URL } from "@/lib/profile";

/**
 * The feed of all writing: the newest FEED_ITEMS rendered posts and repo artifacts, each post with its
 * whole article in content:encoded. Rendered on request from the blog cache (src/lib/feed.ts builds
 * it), gzipped and conditional.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { posts, postsBySlug } = await getBlogData();
  const articles: FeedItem[] = posts.flatMap((meta) => {
    const post = postsBySlug.get(meta.slug);
    return post ? [postFeedItem(post, SITE_URL)] : [];
  });
  const artifacts: FeedItem[] = getRepoArtifacts().map((artifact) => {
    const url = `${SITE_URL}/ai/${artifact.slug}`;
    return {
      title: artifact.title,
      url,
      publishedAt: artifact.publishedAt,
      updatedAt: artifact.updatedAt,
      summary: artifact.excerpt,
      categories: artifact.tags,
      html: `<p>${escapeHtml(artifact.excerpt)}</p>\n<p><a href="${url}">Open the interactive artifact</a></p>`,
    };
  });
  const items = [...articles, ...artifacts]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, FEED_ITEMS);

  return rssResponse(
    renderRss({
      title: `${PERSON_NAME}: writing`,
      link: `${SITE_URL}/blog`,
      self: `${SITE_URL}/blog/rss.xml`,
      description: `Writing published by ${PERSON_NAME} on Microsoft AI, security and Entra identity, and interactive artifacts.`,
      imageUrl: `${SITE_URL}${FEED_IMAGE.path}`,
      author: PERSON_NAME,
      items,
    }),
    request,
    lastChanged(items),
  );
}

function escapeHtml(text: string): string {
  return text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");
}
