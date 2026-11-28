import type { LatestWritingPost } from "./LatestWriting";

/**
 * TEMPORARY fixture for the home page's "Latest writing" section.
 *
 * These mirror the posts in test/fixtures/blog/documents.json, so the links
 * resolve in an offline build (BLOG_SOURCE=fixtures). They are NOT real
 * articles: replace them with posts from the runtime blog data layer (see the
 * TODO in src/app/page.tsx) and delete this file.
 */
export const LATEST_WRITING_FIXTURE: LatestWritingPost[] = [
  {
    slug: "code-blocks-callouts-and-tables",
    title: "Code blocks, callouts and tables in the article dialect",
    excerpt:
      "A rendering fixture: Pygments-highlighted code, note, tip and warning callouts, task lists and aligned tables.",
    publishedAt: "2026-11-25T12:00:00Z",
    readingTimeMinutes: 2,
    heroImage: {
      url: "/blog-media/code-blocks-callouts-and-tables/hero-80489d0a4773.svg",
      alt: "Title card: Code blocks, callouts and tables",
      width: 1200,
      height: 630,
    },
    tags: ["article-dialect", "markdown"],
  },
  {
    slug: "least-privilege-tool-calls-for-ai-agents",
    title: "Least-privilege tool calls for AI agents: a field guide",
    excerpt:
      "How to give an agent exactly the access a single tool call needs, using workload identity, a policy gateway and short-lived tokens.",
    publishedAt: "2026-11-20T15:00:00Z",
    readingTimeMinutes: 6,
    heroImage: {
      url: "/blog-media/least-privilege-tool-calls-for-ai-agents/hero-de938de3de85.svg",
      alt: "Title card: Least-privilege tool calls for AI agents",
      width: 1200,
      height: 630,
    },
    tags: ["agents", "identity", "mcp", "zero-trust"],
  },
  {
    slug: "legacy-azure-policy-notes",
    title: "Azure Policy notes from the field",
    excerpt: "What a year of policy-as-code taught me.",
    publishedAt: "2026-08-17T10:00:00Z",
    tags: ["Azure Policy", "Governance"],
  },
];
