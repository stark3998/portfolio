"use client";

import { useEffect, useState } from "react";

export interface FtdSection {
  id: string;
  index: string;
  label: string;
}

export default function FtdSectionNav({ sections }: { sections: FtdSection[] }) {
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? "");

  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-15% 0% -70% 0%", threshold: 0 },
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav
      aria-label="Chapters"
      className="sticky top-16 hidden h-[calc(100vh-4rem)] self-start xl:flex xl:flex-col xl:justify-center"
    >
      <ol className="grid gap-0.5 border-l border-rule">
        {sections.map((s) => {
          const active = activeId === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={() => setActiveId(s.id)}
                aria-current={active ? "location" : undefined}
                className={`-ml-px flex items-baseline gap-2.5 border-l-2 py-1.5 pl-3 pr-2 font-display text-sm transition-colors ${
                  active
                    ? "border-seal font-semibold text-ink"
                    : "border-transparent text-ink-muted hover:border-rule-strong hover:text-ink"
                }`}
              >
                <span className="text-xs tabular-nums text-ink-muted">{s.index}</span>
                {s.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
