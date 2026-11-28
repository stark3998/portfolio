"use client";

import { useEffect, useState } from "react";
import type { TocEntry } from "@/lib/blog-types";

/**
 * "On this page" for wide screens: anchor links (they work without script) plus a scroll spy that
 * marks the section in view. The entries come from the post's `toc` (v2 documents) or from its
 * sanitized headings (legacy documents); ids equal the heading ids.
 */
export function TableOfContents({ items }: { items: TocEntry[] }) {
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => element !== null);
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-10% 0% -65% 0%" },
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav aria-labelledby="toc-title" className="max-h-[calc(100vh_-_var(--header-h)_-_4rem)] overflow-y-auto pr-2">
      <h2 id="toc-title" className="t-label font-semibold text-ink">
        On this page
      </h2>
      <ol className="mt-3 grid gap-0.5 border-l border-rule">
        {items.map((item) => {
          const active = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                aria-current={active ? "location" : undefined}
                className={`-ml-px block border-l-2 py-1.5 pr-1 font-display text-sm leading-snug transition-colors ${
                  item.level === 3 ? "pl-6" : "pl-3"
                } ${
                  active
                    ? "border-seal font-semibold text-ink"
                    : "border-transparent text-ink-muted hover:border-rule-strong hover:text-ink"
                }`}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
