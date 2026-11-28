// Analytics helpers for Google Analytics 4 and Microsoft Clarity. Both are
// optional and env-gated (see src/components/AnalyticsProvider.tsx); every
// helper is a no-op until the corresponding script has defined its global.

type EventParams = Record<string, unknown>;

type Gtag = (...args: unknown[]) => void;
type Clarity = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    clarity?: Clarity;
  }
}

// Track custom events
export function trackEvent(eventName: string, parameters: EventParams = {}) {
  if (typeof window === "undefined") return;

  try {
    window.gtag?.("event", eventName, parameters);
    window.clarity?.("event", eventName);
    if (process.env.NODE_ENV !== "production") {
      console.debug(`Event tracked: ${eventName}`, parameters);
    }
  } catch (error) {
    console.error("Error tracking event:", error);
  }
}

// Track page views
export function trackPageView(pagePath: string, pageTitle?: string) {
  if (typeof window === "undefined") return;

  try {
    const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    if (id) {
      window.gtag?.("config", id, {
        page_path: pagePath,
        page_title: pageTitle || document.title,
      });
    }
  } catch (error) {
    console.error("Error tracking page view:", error);
  }
}

// Track CTA clicks
export function trackCTAClick(location: string, action: string, metadata?: EventParams) {
  trackEvent("cta_click", { location, action, ...metadata });
}

// Track project interactions
export function trackProjectView(projectTitle: string, position?: number, metadata?: EventParams) {
  trackEvent("project_view", { project_title: projectTitle, position: position || 0, ...metadata });
}

// Track project detail opens
export function trackProjectDetail(projectTitle: string, metadata?: EventParams) {
  trackEvent("project_detail_view", { project_title: projectTitle, ...metadata });
}

// Track blog reads
export function trackBlogRead(slug: string, title: string, readTime?: number, metadata?: EventParams) {
  trackEvent("blog_read", { slug, title, read_time: readTime || 0, ...metadata });
}

// Track social link clicks
export function trackSocialClick(platform: string, location: string, metadata?: EventParams) {
  trackEvent("social_click", { platform, location, ...metadata });
}

// Track certification clicks
export function trackCertificationClick(certTitle: string, metadata?: EventParams) {
  trackEvent("certification_click", { cert_title: certTitle, ...metadata });
}

// Track external link clicks
export function trackExternalLink(url: string, type: string, metadata?: EventParams) {
  trackEvent("external_link", { url, type, ...metadata });
}

// Track section visibility
export function trackSectionView(sectionId: string, sectionTitle?: string, metadata?: EventParams) {
  trackEvent("section_view", { section_id: sectionId, section_title: sectionTitle || sectionId, ...metadata });
}

// Track filter usage
export function trackFilter(filterType: string, value: string, metadata?: EventParams) {
  trackEvent("filter_used", { filter_type: filterType, value, ...metadata });
}

// Track code copied from blog
export function trackCodeCopy(language?: string, metadata?: EventParams) {
  trackEvent("code_copied", { language: language || "unknown", ...metadata });
}

// Track blog post sharing
export function trackBlogShare(slug: string, platform: string, metadata?: EventParams) {
  trackEvent("blog_shared", { slug, platform, ...metadata });
}
