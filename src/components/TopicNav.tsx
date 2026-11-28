import Link from "next/link";
import { IGNITE_PATH, TOPICS, type TopicId } from "@/lib/topics";

export type TopicNavCurrent = "all" | TopicId | "ignite-2026";

/**
 * The topic filters of the writing: All, the three hubs and Ignite 2026, as links (each hub is
 * its own page, so the filters work without script and every hub can be found and shared).
 */
export function TopicNav({
  current,
  counts,
  className = "",
}: {
  current: TopicNavCurrent;
  /** Posts per entry, when known. */
  counts?: Partial<Record<TopicNavCurrent, number>>;
  className?: string;
}) {
  const entries: { id: TopicNavCurrent; label: string; href: string }[] = [
    { id: "all", label: "All writing", href: "/blog" },
    ...TOPICS.map((topic) => ({ id: topic.id, label: topic.name, href: `/topics/${topic.id}` })),
    { id: "ignite-2026", label: "Ignite 2026", href: IGNITE_PATH },
  ];
  return (
    // Named apart from the footer's "Topics" list: two navigation landmarks must not share a name.
    <nav aria-label="Writing by topic" className={`topic-nav ${className}`}>
      <ul className="flex flex-wrap gap-2">
        {entries.map((entry) => (
          <li key={entry.id}>
            <Link href={entry.href} aria-current={entry.id === current ? "page" : undefined}>
              {entry.label}
              {counts?.[entry.id] !== undefined ? (
                <span className="count">
                  {counts[entry.id]}
                  <span className="sr-only"> {counts[entry.id] === 1 ? "article" : "articles"}</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
