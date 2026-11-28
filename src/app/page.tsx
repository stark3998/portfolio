import type { Metadata } from "next";
import HomeSections from "@/components/HomeSections";
import { JsonLd } from "@/components/JsonLd";
import { PageTransition } from "@/components/PageTransition";
import { getBlogData } from "@/lib/blog";
import type { BlogPost } from "@/lib/blog";
import { nowTracking, startHere } from "@/lib/entry-points";
import { toPostSummary } from "@/lib/post-display";
import { pageMetadata } from "@/lib/seo";
import { getProfilePageSchema } from "@/lib/structuredData";
import { KNOWS_ABOUT } from "@/lib/profile";
import { writingCounts } from "@/lib/content";

const TITLE = "Jatin Madan — Enterprise AI Security & Microsoft Entra Identity";
const DESCRIPTION =
  "Jatin Madan, Engineering Manager 2 and Enterprise AI Program Architect at Deloitte: enterprise AI security and governance, Microsoft Entra identity modernization, and Frontier Threat Defense.";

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
  return (
    <PageTransition>
      <JsonLd data={getProfilePageSchema({ name: TITLE, description: DESCRIPTION })} />
      <HomeSections
        latestPosts={(all ?? []).slice(0, LATEST_POSTS).map(toPostSummary)}
        topicCounts={all ? writingCounts(all) : null}
        start={startHere(all ?? [])}
        tracking={nowTracking(all)}
      />
    </PageTransition>
  );
}
