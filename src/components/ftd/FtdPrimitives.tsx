import type { ReactNode } from "react";
import { ftdCitations, ftdSources } from "@/lib/ftdCitations";
import { CiteChip } from "./CiteChip";

/* ------------------------------------------------------------------ */
/* <Cite>: inline source chip(s). Resolved here, on the server, so the */
/* citation library never ships to the browser.                        */
/* ------------------------------------------------------------------ */

export function Cite({ ids }: { ids?: string | string[] }) {
  const list = ids === undefined ? [] : Array.isArray(ids) ? ids : [ids];
  return (
    <>
      {list.map((id) => {
        const entry = ftdCitations[id];
        if (!entry) return null;
        return (
          <CiteChip
            key={id}
            entry={{
              code: entry.code,
              title: entry.title,
              quote: entry.quote,
              sourceName: ftdSources[entry.code]?.name,
            }}
          />
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* <TechDetail>: the engineering detail behind a card, as a native     */
/* disclosure (no script, and the text stays in the page).             */
/* ------------------------------------------------------------------ */

export function TechDetail({ summary = "Technical detail", children }: { summary?: string; children: ReactNode }) {
  return (
    <details className="disclosure mt-4 border-t border-rule pt-2">
      <summary>{summary}</summary>
      <div className="t-small mt-2 space-y-2 rounded-[var(--radius)] bg-sunken p-4 text-ink-muted">{children}</div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Shared card surface for the narrative.                              */
/* ------------------------------------------------------------------ */

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`surface p-5 sm:p-6 ${className}`}>{children}</div>;
}
