/**
 * How a cited source is named, on the page (References, src/lib/references.ts) and in the JSON-LD
 * (BlogPosting.citation, src/lib/structuredData.ts): its title without the site name Microsoft
 * appends ("| Microsoft Learn") or a trailing ellipsis, and never just its host; and, when the
 * article does not name one, its publisher, read from the host.
 *
 * Pure: unit tested in test/references.test.ts. Runs in Node directly too.
 */

/** Site names Microsoft appends to page titles; the domain and the Learn badge already say it. */
export const SITE_SUFFIX = /\s*\|\s*Microsoft (?:Learn|Community Hub)\s*$/iu;
const ELLIPSIS = /\s*(?:\.{3}|…)\s*$/u;

/** Sources whose recorded title is only their host, by host and path: the title the page carries. */
const KNOWN_TITLES: Readonly<Record<string, string>> = {
  "news.microsoft.com/events/ignite/2026/book-of-news": "Microsoft Ignite 2026 Book of News",
};

/** Publishers by host, for sources the article does not attribute. */
const PUBLISHERS: readonly (readonly [RegExp, string])[] = [
  [/(?:^|\.)microsoft\.com$/u, "Microsoft"],
  [/(?:^|\.)okta\.com$/u, "Okta"],
];

function parse(url: string | undefined): URL | undefined {
  if (!url) return undefined;
  try {
    return new URL(url);
  } catch {
    return undefined;
  }
}

function hostOf(url: URL): string {
  return url.hostname.replace(/^www\./u, "").toLowerCase();
}

/** The host and path, without "www." or a trailing slash: news.microsoft.com/events/ignite/2026/book-of-news. */
function location(url: URL): string {
  return `${hostOf(url)}${url.pathname.replace(/\/+$/u, "")}`;
}

/**
 * A source's title as readers see it. A title that is only the host (as some footnotes record it)
 * becomes the page's known title, or its host and path: more than the domain beside it says.
 */
export function sourceTitle(title: string, url?: string): string {
  const cleaned = title.replace(SITE_SUFFIX, "").replace(ELLIPSIS, "").trim() || title.trim();
  const parsed = parse(url);
  if (parsed && cleaned.toLowerCase().replace(/^www\./u, "") === hostOf(parsed)) {
    return KNOWN_TITLES[location(parsed)] ?? location(parsed);
  }
  return cleaned;
}

/** The publisher of a source, from its host: "Microsoft" for *.microsoft.com, "Okta" for *.okta.com. */
export function publisherFromUrl(url: string | undefined): string | undefined {
  const parsed = parse(url);
  if (!parsed) return undefined;
  const host = hostOf(parsed);
  return PUBLISHERS.find(([pattern]) => pattern.test(host))?.[1];
}
