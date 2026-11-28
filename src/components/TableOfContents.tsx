"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { TocEntry } from "@/lib/blog-types";

/**
 * "On This Page" sidebar. The entries come from the post's `toc` (v2 documents) or from the
 * sanitized headings (legacy documents), both computed at build time; ids equal the heading ids.
 */
export function TableOfContents({ items }: { items: TocEntry[] }) {
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const headingElements = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => element !== null);

    // Scroll-spy: highlight the heading currently in view.
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-10% 0% -60% 0%" }
    );

    headingElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  const handleClick = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
    }
  };

  return (
    <motion.aside
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="sticky top-20 p-4 rounded-lg bg-slate-50 border border-slate-200 max-h-[calc(100vh-120px)] overflow-y-auto"
    >
      <h4 className="font-heading font-semibold text-sm text-slate-dark mb-4">
        On This Page
      </h4>

      <nav className="space-y-2">
        {items.map((heading) => (
          <motion.button
            key={heading.id}
            onClick={() => handleClick(heading.id)}
            className={`block text-left text-sm transition-colors ${
              activeId === heading.id
                ? "text-azure font-semibold"
                : "text-slate-mid hover:text-azure"
            }`}
            style={{ paddingLeft: `${(heading.level - 2) * 12}px` }}
            whileHover={{ x: 4 }}
          >
            {heading.text}
          </motion.button>
        ))}
      </nav>
    </motion.aside>
  );
}
