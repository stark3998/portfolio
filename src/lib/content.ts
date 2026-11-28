import { getAllPosts } from "./blog";
import type { BlogPostMeta } from "./blog";
import { TOPIC_IDS, isIgnite2026, postsInTopic, type TopicId } from "./topics";
import { artifacts, ArtifactManifestEntry } from "@content/artifacts";

export type ContentType = "article" | "artifact";
export type ContentSource = "cosmos" | "repo";

export interface ContentItemMeta {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  updatedAt?: string;
  category: string;
  tags: string[];
  type: ContentType;
  source: ContentSource;
  /** For repo/external artifacts: URL of the standalone HTML document. */
  artifactUrl?: string;
  sourceUrl?: string;
}

export interface ContentItem extends ContentItemMeta {
  /** Inline HTML (Cosmos-hosted articles/artifacts). */
  htmlContent?: string;
}

const DEFAULT_CATEGORY = "General";

/** An item belongs to the AI section if it's an interactive artifact or AI-tagged. */
export function isAIItem(item: ContentItemMeta): boolean {
  if (item.type === "artifact") return true;
  if (item.category?.toLowerCase() === "ai") return true;
  return item.tags?.some((t) => t.toLowerCase() === "ai") ?? false;
}

function artifactToItem(entry: ArtifactManifestEntry): ContentItem {
  return {
    slug: entry.slug,
    title: entry.title,
    excerpt: entry.excerpt,
    publishedAt: entry.publishedAt,
    updatedAt: entry.updatedAt,
    category: "AI",
    tags: entry.tags?.length ? entry.tags : ["AI"],
    type: "artifact",
    source: "repo",
    artifactUrl: `/artifacts/${entry.file}`,
  };
}

function repoArtifacts(): ContentItem[] {
  return artifacts.map(artifactToItem);
}

function sortByDateDesc(items: ContentItem[]): ContentItem[] {
  return [...items].sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

/**
 * All content: Cosmos posts + repo artifacts, newest first. Reads the blog, so callers render on
 * request. Every Cosmos post renders at /blog/<slug> (a legacy v1 "artifact" document too: its HTML
 * is sanitized like any article); /ai/<slug> serves the repo artifacts only.
 */
export async function getAllItems(): Promise<ContentItem[]> {
  const posts = await getAllPosts();
  const cosmosItems: ContentItem[] = posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
    category: p.category || DEFAULT_CATEGORY,
    tags: p.tags ?? [],
    type: "article",
    source: "cosmos",
    sourceUrl: p.sourceUrl,
  }));

  return sortByDateDesc([...cosmosItems, ...repoArtifacts()]);
}

/** AI-only content for the /ai section. */
export async function getAIItems(): Promise<ContentItem[]> {
  const all = await getAllItems();
  return all.filter(isAIItem);
}

/** Distinct categories present across all content (for filter chips). */
export async function getCategories(): Promise<string[]> {
  const all = await getAllItems();
  const set = new Set(all.map((i) => i.category).filter(Boolean));
  return Array.from(set).sort();
}

/** The repo-hosted artifacts (content/artifacts.ts); never reads the blog, so it works at build time. */
export function getRepoArtifacts(): ContentItem[] {
  return repoArtifacts();
}

/** A repo-hosted artifact by slug (the /ai/<slug> pages). */
export function getRepoArtifact(slug: string): ContentItem | null {
  return repoArtifacts().find((a) => a.slug === slug) ?? null;
}

/**
 * How many entries each writing list holds, for the topic navigation and the topic cards: all
 * writing (posts and repo artifacts, as /blog lists them), each topic hub, and Ignite 2026.
 */
export function writingCounts(posts: readonly BlogPostMeta[]): Record<"all" | TopicId | "ignite-2026", number> {
  const topics = Object.fromEntries(TOPIC_IDS.map((id) => [id, postsInTopic(posts, id).length])) as Record<
    TopicId,
    number
  >;
  return { all: posts.length + artifacts.length, ...topics, "ignite-2026": posts.filter(isIgnite2026).length };
}
