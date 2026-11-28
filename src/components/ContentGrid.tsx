"use client";

import { useMemo, useState } from "react";
import { ContentCard } from "./ContentCard";
import type { ContentItemMeta } from "@/lib/content";

interface ContentGridProps {
  items: ContentItemMeta[];
  showFilters?: boolean;
  emptyMessage?: string;
  /** A category every item shares on this page, so its tag is noise. */
  hideCategory?: string;
  /** Heading level of each item's title: 2 under the page's H1, 3 under a section heading. */
  headingLevel?: 2 | 3;
}

const ALL = "All";

/** A content list with optional category filters (shown when there are two or more categories). */
export function ContentGrid({
  items,
  showFilters = true,
  emptyMessage = "No posts are published yet.",
  hideCategory,
  headingLevel = 2,
}: ContentGridProps) {
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => i.category && set.add(i.category));
    return [ALL, ...Array.from(set).sort()];
  }, [items]);

  const [active, setActive] = useState(ALL);

  const filtered = useMemo(
    () => (active === ALL ? items : items.filter((i) => i.category === active)),
    [items, active],
  );

  if (items.length === 0) {
    return <p className="t-small mt-8 text-ink-muted">{emptyMessage}</p>;
  }

  return (
    <div className="mt-8">
      {showFilters && categories.length > 2 ? (
        <div role="group" aria-label="Filter by category" className="mb-6 flex flex-wrap gap-2">
          {categories.map((cat) => {
            const pressed = active === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={pressed}
                onClick={() => setActive(cat)}
                className={`t-ui min-h-9 rounded-full border px-3.5 py-1 font-medium transition-colors ${
                  pressed ? "border-ink bg-ink text-paper" : "border-rule-strong/70 text-ink hover:border-ink"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="ruled-list border-y border-rule" aria-live="polite">
        {filtered.map((item) => (
          <ContentCard
            key={`${item.type}:${item.slug}`}
            item={item}
            hideCategory={hideCategory}
            headingLevel={headingLevel}
          />
        ))}
      </div>
    </div>
  );
}
