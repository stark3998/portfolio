import type { Metadata } from "next";
import HomeSections from "@/components/HomeSections";
import { JsonLd } from "@/components/JsonLd";
import { PageTransition } from "@/components/PageTransition";
import { getBlogData } from "@/lib/blog";
import type { BlogPost } from "@/lib/blog";
import { nowTracking, startHere } from "@/lib/entry-points";
import { toPostSummary } from "@/lib/post-display";
import { pageMetadata } from "@/lib/seo";
import { getWebPageSchema } from "@/lib/structuredData";
import { KNOWS_ABOUT } from "@/lib/profile";
import { writingCounts } from "@/lib/content";

const TITLE = "Jatin Madan — Enterprise AI Security & Microsoft Entra Identity";
const DESCRIPTION =
  "Jatin Madan, Enterprise AI Program Architect at Deloitte: enterprise AI security and governance, and Microsoft Entra identity for people, apps and AI agents.";

/** How many posts "Writing" shows: the newest leads, three follow. */
const LATEST_POSTS = 4;

export const metadata: Metadata = pageMetadata({
  absoluteTitle: TITLE,
  description: DESCRIPTION,
  path: "/",
  keywords: ["Jatin Madan", ...KNOWS_ABOUT],
});

/** The newest posts are read at runtime (behind the blog cache). */
export const dynamic = "force-dynamic";

/** The posts, or none when the blog cannot be read yet: the home page never fails for it. */
async function posts(): Promise<BlogPost[] | null> {
  try {
    return (await getBlogData()).posts;
  } catch (error) {
    console.error(`[home] latest writing unavailable: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

export default async function Home() {
  const all = await posts();
  const start = startHere(all ?? []);
  // The Start here article is already in the hero: Writing leads with the next newest.
  const latest = (all ?? [])
    .filter((post) => `/blog/${post.slug}` !== start.href)
    .slice(0, LATEST_POSTS)
    .map(toPostSummary);
  return (
    <PageTransition>
      <JsonLd data={getWebPageSchema({ path: "/", name: TITLE, description: DESCRIPTION, aboutPerson: true })} />
      <HomeSections
        latestPosts={latest}
        topicCounts={all ? writingCounts(all) : null}
        start={start}
        tracking={nowTracking(all)}
      />
    </PageTransition>
  );
}
