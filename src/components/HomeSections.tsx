import Hero from "@/components/Hero";
import WorkShowcase from "@/components/WorkShowcase";
import LatestWriting from "@/components/LatestWriting";
import FrontierThreatDefense from "@/components/FrontierThreatDefense";
import Background from "@/components/Background";
import ContactCta from "@/components/ContactCta";
import type { EntryPoint, Tracking } from "@/lib/entry-points";
import type { PostSummary } from "@/lib/post-display";
import type { TopicId } from "@/lib/topics";

/**
 * The home page, in reading order: who (the name, the ways in, the identity strip, proof), the
 * work, the newest writing and its topics, Frontier Threat Defense, the record, and a way to get in
 * touch. Everything here is a server component; the only script is the links that animate into the
 * page they open.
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
      <WorkShowcase />
      <LatestWriting posts={latestPosts} topicCounts={topicCounts} />
      <FrontierThreatDefense />
      <Background />
      <ContactCta />
    </>
  );
}
