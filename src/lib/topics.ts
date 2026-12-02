/**
 * Topic hubs (/topics/<id>) and the Microsoft Ignite 2026 hub (/ignite-2026): which posts belong
 * where, decided from the blog data alone (the post's pillar and tags, src/lib/blog.ts), and which
 * hub a retired post's address is closest to (topicOfSlug). Pure functions, unit tested in
 * test/topics.test.ts.
 */
import type { BlogPostMeta } from "./blog-types.ts";
import type { WorkId } from "./work.ts";

/** Blog Writer's pillars (published-blogs v2 `pillar`), each with a hub. */
export const TOPIC_IDS = ["agents", "identity", "governance"] as const;
export type TopicId = (typeof TOPIC_IDS)[number];

export interface Topic {
  id: TopicId;
  /** Short name: navigation, chips, cards. */
  name: string;
  /** The name inside a sentence: "More on identity". */
  noun: string;
  /** The hub's H1. */
  title: string;
  /** The hub's <title> (with the name, at most 60 characters): what people search for. */
  metaTitle: string;
  /** One line of value, for the topic cards. */
  summary: string;
  /**
   * The hub's introduction: one or two sentences, answer first, on what its articles cover. Name only
   * what published articles cover, never topics still to come.
   */
  intro: string;
  /** Tags (besides the pillar itself) that also put a post in this hub. */
  tags: readonly string[];
  /** Work from the showcase (src/lib/work.ts) that belongs with this topic. */
  work: readonly WorkId[];
  /** What the hub is about, as an entity search engines know: CollectionPage.about. */
  entity: { name: string; sameAs: string };
}

export const TOPICS: readonly Topic[] = [
  {
    id: "agents",
    name: "AI agents",
    noun: "AI agents",
    title: "AI agents on Microsoft Foundry, Copilot Studio and Agent 365",
    metaTitle: "AI agents on Microsoft Foundry and Agent 365",
    summary: "Building, securing and running agents on Microsoft Foundry, Copilot Studio and Agent 365.",
    intro:
      "How to secure AI agents on Microsoft Foundry, Copilot Studio and Windows: tool scope enforced outside the model, MCP authorization, egress isolation, red-team gates and cutoff drills. Most articles set out what to prove before an agent can write in production.",
    tags: ["agents", "ai-agents", "agentic-ai", "mcp", "copilot-studio", "agent-365", "hosted-agents"],
    work: ["roadtrip-copilot"],
    entity: { name: "Microsoft Foundry", sameAs: "https://learn.microsoft.com/azure/foundry/" },
  },
  {
    id: "identity",
    name: "Identity",
    noun: "identity",
    title: "Microsoft Entra identity for people, apps and agents",
    metaTitle: "Microsoft Entra ID and Agent ID",
    summary: "Microsoft Entra ID, External ID and Agent ID: modern identity for people, apps and agents.",
    intro:
      "Microsoft Entra controls for AI agents and the tenants that host them: Agent ID and agent users, Conditional Access for agents, Global Secure Access, and Entra backup and recovery. Several articles plan the work around an Okta-to-Entra cutover.",
    tags: [
      "identity",
      "entra",
      "entra-id",
      "entra-agent-id",
      "entra-external-id",
      "microsoft-entra",
      "azure-entra",
      "workload-identity-federation",
      "identity-governance",
      "identity-and-access-management",
      "conditional-access",
      "pim",
    ],
    work: ["entra-permissions-analyzer", "external-id-lab"],
    entity: { name: "Microsoft Entra", sameAs: "https://learn.microsoft.com/entra/" },
  },
  {
    id: "governance",
    name: "Governance",
    noun: "governance",
    title: "Governance for the Microsoft cloud and the AI on it",
    metaTitle: "Microsoft cloud and AI governance",
    summary: "Sovereignty, policy, audit and compliance: keeping Azure and AI under control.",
    intro:
      "Governance for AI agents on the Microsoft cloud: where their data goes (sovereignty, egress, data loss prevention), which tools they may use (Azure Policy, Foundry tool controls) and how they are contained on Windows. Most articles list the evidence to collect before go-live.",
    tags: [
      "governance",
      "ai-governance",
      "agent-governance",
      "cloud-governance",
      "azure-policy",
      "compliance",
      "sovereign-cloud",
      "digital-sovereignty",
    ],
    work: ["entra-permissions-analyzer"],
    entity: { name: "Azure governance", sameAs: "https://learn.microsoft.com/azure/governance/" },
  },
];

/** The hub's own feed: the posts it lists, in full (src/app/topics/[pillar]/rss.xml/route.ts). */
export function topicFeedPath(id: TopicId): string {
  return `/topics/${id}/rss.xml`;
}

export function isTopicId(value: string): value is TopicId {
  return (TOPIC_IDS as readonly string[]).includes(value);
}

export function topic(id: TopicId): Topic {
  const found = TOPICS.find((t) => t.id === id);
  if (!found) throw new Error(`Unknown topic ${id}`);
  return found;
}

/** "Azure Policy" and "azure-policy" are the same tag. */
export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/[\s_]+/gu, "-");
}

type TopicPost = Pick<BlogPostMeta, "pillar" | "tags">;

/** In the hub: the post's pillar is the topic, or one of its tags is one of the topic's tags. */
export function isInTopic(post: TopicPost, id: TopicId): boolean {
  if (post.pillar === id) return true;
  const tags = new Set(topic(id).tags);
  return post.tags.some((tag) => tags.has(normalizeTag(tag)));
}

export function postsInTopic<T extends TopicPost>(posts: readonly T[], id: TopicId): T[] {
  return posts.filter((post) => isInTopic(post, id));
}

/** The topic a post is filed under: its pillar when that has a hub. */
export function primaryTopic(post: Pick<BlogPostMeta, "pillar">): Topic | undefined {
  return post.pillar && isTopicId(post.pillar) ? topic(post.pillar) : undefined;
}

/** "agents" and "agent" are the same word; "access" and short words keep their s. */
function singular(word: string): string {
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

/**
 * The hub closest to a retired post, from its address alone (a tombstone keeps no title or tags):
 * the topic whose id and tags cover the most words of the slug, a tag of several words only where
 * they stand together. "entra-conditional-access-for-agents" is identity ("entra",
 * "conditional-access") more than AI agents ("agents"). Undefined when no word matches; a tie goes
 * to the topic listed first.
 */
export function topicOfSlug(slug: string): Topic | undefined {
  const words = slug.toLowerCase().split(/[^a-z0-9]+/u).filter(Boolean).map(singular);
  let closest: Topic | undefined;
  let most = 0;
  for (const candidate of TOPICS) {
    const covered = new Set<number>();
    for (const term of [candidate.id, ...candidate.tags]) {
      const parts = term.split("-").map(singular);
      for (let start = 0; start + parts.length <= words.length; start += 1) {
        if (parts.every((part, offset) => words[start + offset] === part)) {
          parts.forEach((_, offset) => covered.add(start + offset));
        }
      }
    }
    if (covered.size > most) {
      closest = candidate;
      most = covered.size;
    }
  }
  return closest;
}

/* ------------------------------------------------------------------ */
/* Microsoft Ignite 2026                                               */
/* ------------------------------------------------------------------ */

export const IGNITE_PATH = "/ignite-2026";

const YEAR = /(?:19|20)\d{2}/gu;
const IGNITE_2026_TITLE = /ignite\s*2026/iu;
const IGNITE_YEAR_TITLE = /ignite\s*((?:19|20)\d{2})/iu;

/**
 * A post about Microsoft Ignite 2026: its title says "Ignite 2026", or one of its tags contains
 * "ignite" (case-insensitive). A tag or title that names another Ignite year (ignite2025, "at
 * Ignite 2025") does not count: those posts are about a different event.
 */
export function isIgnite2026(post: Pick<BlogPostMeta, "title" | "tags">): boolean {
  if (IGNITE_2026_TITLE.test(post.title)) return true;
  const titleYear = post.title.match(IGNITE_YEAR_TITLE)?.[1];
  if (titleYear && titleYear !== "2026") return false;
  return post.tags.some((tag) => {
    if (!/ignite/iu.test(tag)) return false;
    const years: string[] = tag.match(YEAR) ?? [];
    return years.length === 0 || years.includes("2026");
  });
}

/** The Ignite 2026 posts grouped by topic hub (in TOPICS order), then anything without a hub. */
export function groupByTopic<T extends Pick<BlogPostMeta, "pillar">>(
  posts: readonly T[],
): { topic?: Topic; posts: T[] }[] {
  const groups: { topic?: Topic; posts: T[] }[] = TOPICS.map((t) => ({
    topic: t,
    posts: posts.filter((post) => post.pillar === t.id),
  }));
  groups.push({ posts: posts.filter((post) => !primaryTopic(post)) });
  return groups.filter((group) => group.posts.length > 0);
}
