"use client";

import { useEffect } from "react";
import { ArtifactHeader } from "./ArtifactHeader";

interface NativeArtifactProps {
  title: string;
  description?: string;
  /** Scoped, re-themed stylesheet (under `.ftd-doc`). */
  css: string;
  /** Inner body content of the source document. */
  html: string;
  /** The document's own interaction scripts (tabs, modals, citations). */
  js: string;
  /** Citation data map, as a JSON string. */
  cite: string;
  /** URL of the original standalone HTML, for "open in new tab". */
  src?: string;
}

/**
 * Renders an FTD document natively inside the portfolio app (no iframe):
 * injects the scoped/re-themed stylesheet and citation data, mounts the body
 * content, and runs the document's own interaction scripts once after mount.
 *
 * Note for the CSP: running the scripts with `new Function` needs
 * 'unsafe-eval' on these pages.
 */
export function NativeArtifact({ title, description, css, html, js, cite, src }: NativeArtifactProps) {
  useEffect(() => {
    try {
      // The source scripts are self-contained IIFEs that wire up tabs, modal
      // panels and citation popovers against the now-mounted DOM.
      new Function(js)();
    } catch (err) {
      console.error("FTD native init failed", err);
    }
    return () => {
      document.body.classList.remove("mdl-open");
    };
  }, [js]);

  return (
    <div>
      <ArtifactHeader title={title} description={description} src={src} srcLabel="Original document" />

      {/* Scoped, re-themed stylesheet */}
      <style dangerouslySetInnerHTML={{ __html: css }} />

      {/* Citation data consumed by the document's scripts */}
      <script type="application/json" id="citeData" dangerouslySetInnerHTML={{ __html: cite }} />

      {/* Document body, rendered natively. It is a light document in either colour scheme. */}
      <div className="ftd-doc border-t border-rule" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
