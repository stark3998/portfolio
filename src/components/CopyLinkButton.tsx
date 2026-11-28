"use client";

import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";

/** Copies the article URL; the label confirms it ("Link copied") for two seconds. */
export function CopyLinkButton({ url }: { url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
      trackEvent("blog_shared", { label: "copy" });
    } catch {
      setState("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="t-ui inline-flex min-h-11 items-center font-semibold text-ink underline decoration-[color-mix(in_oklab,var(--seal)_60%,transparent)] underline-offset-[0.22em] hover:decoration-seal"
    >
      <span aria-live="polite">
        {state === "copied" ? "Link copied" : state === "failed" ? "Copy failed: use the address bar" : "Copy link"}
      </span>
    </button>
  );
}
