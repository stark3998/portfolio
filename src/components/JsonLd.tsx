import { serializeJsonLd } from "@/lib/structuredData";

/**
 * JSON-LD as a native <script type="application/ld+json">, rendered into the static HTML (next/script
 * would inject it on the client, after crawlers read the page). "<" is escaped as \u003c, so text
 * from documents (titles, excerpts, citations) can never close the element.
 */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
