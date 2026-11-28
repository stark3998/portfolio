import Hero from "@/components/Hero";
import ProofPoints from "@/components/ProofPoints";
import WorkShowcase from "@/components/WorkShowcase";
import LatestWriting from "@/components/LatestWriting";
import Background from "@/components/Background";
import ContactCta from "@/components/ContactCta";
import type { EntryPoint, Tracking } from "@/lib/entry-points";
import type { PostSummary } from "@/lib/post-display";
import type { TopicId } from "@/lib/topics";

/**
 * The home page, in reading order: who (the name, a picture of the work, the ways in), the work,
 * four proof points, the newest writing and its topics, the record, and a way to get in touch.
 * Everything here is a server component; the only script is the links that animate into the page
 * they open.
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
      <div className="page-container">
        <ProofPoints className="border-y border-rule py-10 sm:py-12" />
      </div>
      <LatestWriting posts={latestPosts} topicCounts={topicCounts} />
      <Background />
      <ContactCta />
    </>
  );
}
