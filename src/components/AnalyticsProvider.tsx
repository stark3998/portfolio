"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  trackCertificationClick,
  trackCTAClick,
  trackEvent,
  trackProjectDetail,
  trackSectionView,
  trackSocialClick,
} from "@/lib/analytics";

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();

function loadScript(src: string) {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

/** Run after the page has settled, so analytics never competes with rendering. */
function whenIdle(callback: () => void) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(callback, { timeout: 4000 });
  } else {
    setTimeout(callback, 2000);
  }
}

function loadGoogleAnalytics(id: string) {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  // gtag.js reads Arguments objects from the data layer, so this must push `arguments`.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", id);
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
}

function loadClarity(id: string) {
  if (window.clarity) return;
  const clarity = function () {
    // eslint-disable-next-line prefer-rest-params
    (clarity.q = clarity.q || []).push(arguments);
  } as NonNullable<Window["clarity"]>;
  window.clarity = clarity;
  loadScript(`https://www.clarity.ms/tag/${encodeURIComponent(id)}`);
}

/**
 * Click tracking by delegation: server-rendered links carry data-track-*
 * attributes, so no section needs to become a client component for analytics.
 *   data-track="cta"            data-track-location, data-track-action
 *   data-track="social"         data-track-platform, data-track-location
 *   data-track="certification"  data-track-label
 *   data-track="event"          data-track-name, data-track-label
 */
function onDocumentClick(event: MouseEvent) {
  const target = (event.target as Element | null)?.closest<HTMLElement>("[data-track]");
  if (!target || target.tagName === "DETAILS") return;
  const data = target.dataset;
  switch (data.track) {
    case "cta":
      trackCTAClick(data.trackLocation ?? "unknown", data.trackAction ?? "unknown");
      break;
    case "social":
      trackSocialClick(data.trackPlatform ?? "unknown", data.trackLocation ?? "unknown");
      break;
    case "certification":
      trackCertificationClick(data.trackLabel ?? "unknown");
      break;
    case "event":
      trackEvent(data.trackName ?? "click", { label: data.trackLabel });
      break;
  }
}

/** <details data-track="project" data-track-label="..."> opening counts as a project detail view. */
function onDetailsToggle(event: Event) {
  const details = event.target as HTMLElement | null;
  if (!(details instanceof HTMLDetailsElement) || !details.open) return;
  if (details.dataset.track === "project") trackProjectDetail(details.dataset.trackLabel ?? "unknown");
}

export function AnalyticsProvider() {
  const pathname = usePathname();

  useEffect(() => {
    if (!GA_ID && !CLARITY_ID) return;
    whenIdle(() => {
      if (GA_ID) loadGoogleAnalytics(GA_ID);
      if (CLARITY_ID) loadClarity(CLARITY_ID);
    });
  }, []);

  useEffect(() => {
    document.addEventListener("click", onDocumentClick);
    document.addEventListener("toggle", onDetailsToggle, true);
    return () => {
      document.removeEventListener("click", onDocumentClick);
      document.removeEventListener("toggle", onDetailsToggle, true);
    };
  }, []);

  // Section views: each section marked data-track-section reports once per page view.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-track-section]"));
    if (sections.length === 0 || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          trackSectionView(el.id || "section", el.dataset.trackSection);
          observer.unobserve(el);
        }
      },
      // Fires when a section's top passes 65% of the viewport, however tall the section is.
      { rootMargin: "0px 0px -35% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
