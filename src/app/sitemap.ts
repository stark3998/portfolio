import { MetadataRoute } from "next";
import { getAllItems, getRepoArtifacts, isAIItem } from "@/lib/content";
import { getAllPosts, getArchivedPosts } from "@/lib/blog";
import { EDITORIAL_UPDATED } from "@/lib/editorial";
import { igniteHubUpdated } from "@/lib/ignite2026";
import { PROFILE_UPDATED, SITE_URL } from "@/lib/profile";
import { IGNITE_PATH, TOPIC_IDS, postsInTopic } from "@/lib/topics";

/** Lists posts from Cosmos DB: rendered on request (the blog cache keeps it cheap). */
export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];

/** The newest publication (or update) among posts: when a hub last changed. */
function newest(posts: { publishedAt: string; updatedAt?: string }[]): Date | undefined {
  const times = posts.map((post) => Date.parse(post.updatedAt ?? post.publishedAt)).filter((t) => !Number.isNaN(t));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

function day(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** An entry, dated only when there is a date to vouch for. */
function page(path: string, lastModified?: Date): Entry {
  return { url: `${SITE_URL}${path}`, ...(lastModified ? { lastModified } : {}) };
}

/**
 * Every indexable page, dated only when the date is true: a listing by its newest entry, a hub by
 * its newest post (or tracker change), a post by its content date, /about and the editorial
 * standards by their own dates. Every published post is listed, the ones beyond the lists'
 * BLOG_MAX_POSTS (the archive, which renders on demand) included. Pages with no date to vouch for (the work, contact) carry no
 * lastmod rather than the time of the request, which search engines learn to ignore. No
 * changefreq or priority: Google and Bing ignore both.
 *
 * Left out: a topic hub with no posts (it is noindex: a soft 404 otherwise), and a post whose
 * canonical URL is another page (a sitemap lists canonical URLs only).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, items, archived] = await Promise.all([getAllPosts(), getAllItems(), getArchivedPosts()]);
  const artifacts = getRepoArtifacts();
  const everything = [...posts, ...artifacts];

  const staticPages: Entry[] = [
    page("", newest(everything)),
    page("/work"),
    page("/blog", newest(everything)),
    page("/about", new Date(PROFILE_UPDATED)),
    page("/editorial", day(EDITORIAL_UPDATED)),
    page("/ai", newest(items.filter(isAIItem))),
    page("/contact"),
  ];

  // The topic hubs change when a post in them does; the Ignite 2026 hub also when its tracker does.
  const hubs: Entry[] = [
    ...TOPIC_IDS.flatMap((id) => {
      const inHub = postsInTopic(posts, id);
      return inHub.length > 0 ? [page(`/topics/${id}`, newest(inHub))] : [];
    }),
    page(IGNITE_PATH, igniteHubUpdated(posts)),
  ];

  const ownCanonical = (slug: string, canonicalUrl?: string) => !canonicalUrl || canonicalUrl === `${SITE_URL}/blog/${slug}`;
  const postPages: Entry[] = [
    ...posts
      .filter((post) => ownCanonical(post.slug, post.canonicalUrl))
      .map((post) => page(`/blog/${post.slug}`, new Date(post.updatedAt ?? post.publishedAt))),
    ...archived
      .filter((post) => ownCanonical(post.id, post.canonicalUrl))
      .map((post) => page(`/blog/${post.id}`, post.contentDate ? new Date(post.contentDate) : undefined)),
  ];
  const artifactPages: Entry[] = artifacts.map((item) =>
    page(`/ai/${item.slug}`, new Date(item.updatedAt ?? item.publishedAt)),
  );

  return [...staticPages, ...hubs, ...postPages, ...artifactPages];
}
