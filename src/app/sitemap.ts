import { MetadataRoute } from "next";
import { getAllItems } from "@/lib/content";
import { getAllPosts } from "@/lib/blog";
import { IGNITE_PATH, TOPIC_IDS, isIgnite2026, postsInTopic } from "@/lib/topics";

/** Lists posts from Cosmos DB: rendered on request (the blog cache keeps it cheap). */
export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];

/** The newest publication (or update) among posts: when a hub last changed. */
function newest(posts: { publishedAt: string; updatedAt?: string }[]): Date | undefined {
  const times = posts.map((post) => Date.parse(post.updatedAt ?? post.publishedAt)).filter((t) => !Number.isNaN(t));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://jatinmadan.com";
  const [items, posts] = await Promise.all([getAllItems(), getAllPosts()]);
  const now = new Date();

  const staticPages: Entry[] = (
    [
      { url: "", changeFrequency: "weekly", priority: 1 },
      { url: "/work", changeFrequency: "monthly", priority: 0.9 },
      { url: "/blog", changeFrequency: "weekly", priority: 0.9 },
      { url: "/about", changeFrequency: "monthly", priority: 0.8 },
      { url: "/frontier-threat-defense", changeFrequency: "monthly", priority: 0.8 },
      { url: "/ai", changeFrequency: "weekly", priority: 0.7 },
      { url: "/contact", changeFrequency: "monthly", priority: 0.6 },
    ] as const
  ).map((page) => ({ ...page, url: `${baseUrl}${page.url}`, lastModified: now }));

  // The topic hubs and the Ignite 2026 hub change when a post in them does.
  const hubs: Entry[] = [
    ...TOPIC_IDS.map((id) => ({ path: `/topics/${id}`, posts: postsInTopic(posts, id) })),
    { path: IGNITE_PATH, posts: posts.filter(isIgnite2026) },
  ].map((hub) => ({
    url: `${baseUrl}${hub.path}`,
    changeFrequency: "weekly" as const,
    priority: 0.8,
    lastModified: newest(hub.posts) ?? now,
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
