import Link from "next/link";
import { IGNITE_PATH, TOPICS, type TopicId } from "@/lib/topics";

/**
 * The topic hubs as cards, each with one line on what it covers and how many articles it holds:
 * the three pillars and Microsoft Ignite 2026.
 */
export function TopicCards({
  counts,
  headingLevel = 3,
}: {
  counts: Record<TopicId | "ignite-2026", number>;
  headingLevel?: 3 | 4;
}) {
  const Heading = headingLevel === 4 ? "h4" : "h3";
  const cards = [
    ...TOPICS.map((topic) => ({
      id: topic.id as TopicId | "ignite-2026",
      name: topic.name,
      summary: topic.summary,
      href: `/topics/${topic.id}`,
    })),
    {
      id: "ignite-2026" as const,
      name: "Microsoft Ignite 2026",
      summary: "What shipped at Ignite 2026 for agents, identity and governance, in one place.",
      href: IGNITE_PATH,
    },
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <li key={card.id}>
          <article className="post-card flex h-full flex-col p-5">
            <Heading className="t-h4">
              <Link href={card.href} className="card-link card-title">
                {card.name}
              </Link>
            </Heading>
            <p className="t-small mt-2 text-ink-muted">{card.summary}</p>
            <p className="t-meta mt-auto pt-4 font-medium text-seal">
              {counts[card.id]} {counts[card.id] === 1 ? "article" : "articles"}
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}
