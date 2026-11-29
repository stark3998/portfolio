import Hero from "@/components/Hero";
import WorkAreas from "@/components/WorkAreas";
import WorkShowcase from "@/components/WorkShowcase";
import LatestWriting from "@/components/LatestWriting";
import HomeCredentials from "@/components/HomeCredentials";
import ContactCta from "@/components/ContactCta";
import type { EntryPoint, Tracking } from "@/lib/entry-points";
import type { PostSummary } from "@/lib/post-display";
import type { TopicId } from "@/lib/topics";

/**
 * The home page, in reading order: who (the name, a picture of the projects, the ways in), what
 * Jatin does at work and where he writes about it, the projects, the newest writing and its topics,
 * the credentials, and a way to get in touch. Everything here is a server component; the only
 * script is the links that animate into the page they open.
 */
export default function HomeSections({
  latestPosts,
  topicCounts,
  start,
  tracking,
}: {
  latestPosts: PostSummary[];
  topicCounts: Record<TopicId | "ignite-2026", number> | null;
  start: EntryPoint;
  tracking: Tracking;
}) {
  return (
    <>
      <Hero start={start} tracking={tracking} />
      <WorkAreas counts={topicCounts} />
      <WorkShowcase />
      <LatestWriting posts={latestPosts} topicCounts={topicCounts} />
      <HomeCredentials />
      <ContactCta />
    </>
  );
}
