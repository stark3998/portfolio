import { ViewTransition, type ReactNode } from "react";

/**
 * The page's content, crossfading on navigation: the page you leave fades out, the one you open
 * rises a few pixels as it fades in (globals.css, .vt-page-out / .vt-page-in). Each page wraps its
 * own content, so both ends of every navigation take part; the header and footer stay put.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="vt-page-in" exit="vt-page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
