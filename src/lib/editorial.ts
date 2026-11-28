/**
 * The editorial standards (/editorial): how articles are made, sourced, corrected and credited,
 * and the "Report an error" link every article carries. Facts only; the page says them in full.
 */
import { EMAIL } from "./profile.ts";

export const EDITORIAL_PATH = "/editorial";

/** The day the standards last changed (YYYY-MM-DD): shown on the page. Update it with the text. */
export const EDITORIAL_UPDATED = "2026-11-28";

/** A mailto link that reports an error in an article, with its title and address filled in. */
export function reportErrorHref(title: string, url: string): string {
  const subject = `Correction: ${title}`;
  const body = `Article: ${url}\n\nWhat is wrong, and the source that shows it:\n`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
