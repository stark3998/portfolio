import { getBlogData } from "@/lib/blog";
import { FEED_IMAGE, FEED_ITEMS, lastChanged, postFeedItem, renderRss, rssResponse } from "@/lib/feed";
import { PERSON_NAME, SITE_URL } from "@/lib/profile";
import { isTopicId, postsInTopic, topic, topicFeedPath } from "@/lib/topics";

/**
 * A topic hub's feed (/topics/<pillar>/rss.xml): the newest FEED_ITEMS posts the hub lists, each
 * with its whole article in content:encoded, gzipped and conditional. Only the three pillars have
 * one; anything else is a 404.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ pillar: string }> }) {
  const { pillar } = await params;
  if (!isTopicId(pillar)) {
    return new Response("Not found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  const hub = topic(pillar);
  const { posts, postsBySlug } = await getBlogData();
  const items = postsInTopic(posts, hub.id)
    .slice(0, FEED_ITEMS)
    .flatMap((meta) => {
      const post = postsBySlug.get(meta.slug);
      return post ? [postFeedItem(post, SITE_URL)] : [];
    });

  return rssResponse(
    renderRss({
      title: `${PERSON_NAME}: ${hub.name}`,
      link: `${SITE_URL}/topics/${hub.id}`,
      self: `${SITE_URL}${topicFeedPath(hub.id)}`,
      description: hub.summary,
      imageUrl: `${SITE_URL}${FEED_IMAGE.path}`,
      author: PERSON_NAME,
      items,
    }),
    request,
    lastChanged(items),
  );
}
