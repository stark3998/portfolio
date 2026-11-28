"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface CiteChipData {
  code: string;
  title: string;
  quote: string;
  sourceName?: string;
}

/**
 * An inline source marker that opens the cited quote. The citation text is
 * resolved on the server (see Cite in FtdPrimitives), so only the quotes a
 * page actually uses reach the browser.
 */
export function CiteChip({ entry }: { entry: CiteChipData }) {
  const [open, setOpen] = useState(false);
  const [alignEnd, setAlignEnd] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (!open && wrapRef.current) {
      setAlignEnd(wrapRef.current.getBoundingClientRect().left > window.innerWidth / 2);
    }
    setOpen((value) => !value);
  }

  return (
    <span ref={wrapRef} className="relative inline-block align-super leading-none">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Source ${entry.code}: ${entry.title}`}
        className="ml-0.5 cursor-pointer rounded-sm border-b border-dotted border-seal/60 px-px font-display text-[0.625rem] font-semibold tracking-[0.04em] text-seal hover:border-seal"
      >
        {entry.code}
      </button>
      {open ? (
        <span
          id={panelId}
          className={`absolute top-full z-40 mt-2 block w-80 max-w-[calc(100vw-2.5rem)] rounded-[var(--radius-lg)] border border-rule bg-raised p-4 text-left align-baseline font-display shadow-[0_12px_32px_-12px_rgba(19,35,59,0.35)] ${
            alignEnd ? "right-0" : "left-0"
          }`}
        >
          <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
            <span className="font-semibold text-seal">{entry.code}</span>
            {entry.sourceName ? <span className="font-medium text-ink">{entry.sourceName}</span> : null}
          </span>
          <span className="mt-2 block text-xs font-semibold leading-snug text-ink">{entry.title}</span>
          <span className="mt-1.5 block font-serif text-[0.8125rem] leading-relaxed text-ink-muted">{entry.quote}</span>
        </span>
      ) : null}
    </span>
  );
}
