import type { Metadata } from "next";
import HomeSections from "@/components/HomeSections";
import { JsonLd } from "@/components/JsonLd";
import { LATEST_WRITING_FIXTURE } from "@/components/latestWriting.fixture";
import { pageMetadata } from "@/lib/seo";
import { getProfilePageSchema } from "@/lib/structuredData";
import { KNOWS_ABOUT } from "@/lib/profile";

const TITLE = "Jatin Madan — Enterprise AI Security & Microsoft Entra Identity";
const DESCRIPTION =
  "Jatin Madan, Engineering Manager 2 and Enterprise AI Program Architect at Deloitte: enterprise AI security and governance, Microsoft Entra identity modernization, and Frontier Threat Defense.";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: TITLE,
  description: DESCRIPTION,
  path: "/",
  keywords: ["Jatin Madan", ...KNOWS_ABOUT],
});

/** The GitHub section is fetched at runtime (src/lib/github.ts caches it for 6 hours). */
export const dynamic = "force-dynamic";

export default function Home() {
  // TODO(latest-writing): pass the newest published posts from the runtime blog data layer here
  // (slug, title, excerpt, publishedAt, readingTimeMinutes, heroImage, tags; newest first), then
  // delete src/components/latestWriting.fixture.ts. The fixture mirrors test/fixtures/blog and is
  // not real content.
  const latestPosts = LATEST_WRITING_FIXTURE;

  return (
    <>
      <JsonLd data={getProfilePageSchema({ name: TITLE, description: DESCRIPTION })} />
      <HomeSections latestPosts={latestPosts} />
    </>
  );
}
