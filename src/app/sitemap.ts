import { MetadataRoute } from "next";
import { getAllItems, isAIItem } from "@/lib/content";
import { getAllPosts } from "@/lib/blog";
import { EDITORIAL_UPDATED } from "@/lib/editorial";
import { igniteHubUpdated } from "@/lib/ignite2026";
import { IGNITE_PATH, TOPIC_IDS, postsInTopic } from "@/lib/topics";

/** Lists posts from Cosmos DB: rendered on request (the blog cache keeps it cheap). */
export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];

/** The newest publication (or update) among posts: when a hub last changed. */
function newest(posts: { publishedAt: string; updatedAt?: string }[]): Date | undefined {
  const times = posts.map((post) => Date.parse(post.updatedAt ?? post.publishedAt)).filter((t) => !Number.isNaN(t));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

/**
 * Every page, dated only when the date is true: a listing by its newest entry, a hub by its newest
 * post (or tracker change), a post by its last update, the editorial standards by their own date.
 * Pages with no date to vouch for (the work, about, contact, Frontier Threat Defense) carry no
 * lastmod rather than the time of the request, which search engines learn to ignore.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://jatinmadan.com";
  const [items, posts] = await Promise.all([getAllItems(), getAllPosts()]);
  const latest = newest(items);

  const staticPages: Entry[] = (
    [
      { url: "", changeFrequency: "weekly", priority: 1, lastModified: latest },
      { url: "/work", changeFrequency: "monthly", priority: 0.9 },
      { url: "/blog", changeFrequency: "weekly", priority: 0.9, lastModified: latest },
      { url: "/about", changeFrequency: "monthly", priority: 0.8 },
      { url: "/editorial", changeFrequency: "yearly", priority: 0.4, lastModified: new Date(`${EDITORIAL_UPDATED}T00:00:00Z`) },
      { url: "/frontier-threat-defense", changeFrequency: "monthly", priority: 0.8 },
      { url: "/ai", changeFrequency: "weekly", priority: 0.7, lastModified: newest(items.filter(isAIItem)) },
      { url: "/contact", changeFrequency: "monthly", priority: 0.6 },
    ] satisfies (Omit<Entry, "lastModified"> & { lastModified?: Date })[]
  ).map(({ lastModified, ...page }) => ({
    ...page,
    url: `${baseUrl}${page.url}`,
    ...(lastModified ? { lastModified } : {}),
  }));

  // The topic hubs change when a post in them does; the Ignite 2026 hub also when its tracker does.
  const hubs: Entry[] = [
    ...TOPIC_IDS.map((id) => ({ path: `/topics/${id}`, updated: newest(postsInTopic(posts, id)) })),
    { path: IGNITE_PATH, updated: igniteHubUpdated(posts) },
  ].map((hub) => ({
    url: `${baseUrl}${hub.path}`,
    changeFrequency: "weekly" as const,
    priority: 0.8,
    ...(hub.updated ? { lastModified: hub.updated } : {}),
  }));

  // Posts (Cosmos DB) and repo artifacts.
  const contentPages: Entry[] = items.map((item) => ({
    url: `${baseUrl}${item.type === "artifact" ? `/ai/${item.slug}` : `/blog/${item.slug}`}`,
    changeFrequency: "monthly" as const,
    priority: 0.8,
    lastModified: new Date(item.updatedAt ?? item.publishedAt),
  }));

  return [...staticPages, ...hubs, ...contentPages];
}
