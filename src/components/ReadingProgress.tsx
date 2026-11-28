/**
 * A reading-progress hairline at the top of article pages, driven by a CSS scroll timeline
 * (globals.css, .reading-progress): no script. Browsers without scroll-driven animations simply
 * don't show it.
 */
export function ReadingProgress() {
  return <div className="reading-progress" aria-hidden="true" />;
}
