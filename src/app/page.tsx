import type { Metadata } from "next";
import HomeSections from "@/components/HomeSections";
import { JsonLd } from "@/components/JsonLd";
import type { LatestWritingPost } from "@/components/LatestWriting";
import { getAllPosts } from "@/lib/blog";
import { toLatestWritingPost } from "@/lib/post-display";
import { pageMetadata } from "@/lib/seo";
import { getProfilePageSchema } from "@/lib/structuredData";
import { KNOWS_ABOUT } from "@/lib/profile";

const TITLE = "Jatin Madan — Enterprise AI Security & Microsoft Entra Identity";
const DESCRIPTION =
  "Jatin Madan, Engineering Manager 2 and Enterprise AI Program Architect at Deloitte: enterprise AI security and governance, Microsoft Entra identity modernization, and Frontier Threat Defense.";

/** How many posts "Latest writing" shows: the newest leads, the rest follow as a list. */
const LATEST_POSTS = 4;

export const metadata: Metadata = pageMetadata({
  absoluteTitle: TITLE,
  description: DESCRIPTION,
  path: "/",
  keywords: ["Jatin Madan", ...KNOWS_ABOUT],
});

/** The newest posts and the GitHub section are read at runtime (each behind its own cache). */
export const dynamic = "force-dynamic";

/** The newest posts, or none when the blog cannot be read yet: the home page never fails for it. */
async function latestPosts(): Promise<LatestWritingPost[]> {
  try {
    return (await getAllPosts()).slice(0, LATEST_POSTS).map(toLatestWritingPost);
  } catch (error) {
    console.error(`[home] latest writing unavailable: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
}

export default async function Home() {
  return (
    <>
      <JsonLd data={getProfilePageSchema({ name: TITLE, description: DESCRIPTION })} />
      <HomeSections latestPosts={await latestPosts()} />
    </>
  );
}
