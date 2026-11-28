/**
 * Page metadata (src/lib/seo.ts): titles carry the name only when the result fits in 60
 * characters, so search engines show whole titles.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { TITLE_MAX, fullPageTitle, pageMetadata } from "../src/lib/seo.ts";
import { TOPICS } from "../src/lib/topics.ts";

describe("page titles", () => {
  test("a short title gets the name through the layout's template", () => {
    const metadata = pageMetadata({ title: "Work: Entra and AI agent apps on Azure", description: "D", path: "/work" });
    assert.equal(metadata.title, "Work: Entra and AI agent apps on Azure");
    assert.equal(fullPageTitle("Work: Entra and AI agent apps on Azure"), "Work: Entra and AI agent apps on Azure · Jatin Madan");
    assert.equal((metadata.openGraph as { title?: string }).title, "Work: Entra and AI agent apps on Azure · Jatin Madan");
  });

  test("a title too long for the name stands alone, whole", () => {
    const long = "Entra Agent ID after Ignite 2026: blueprints, PKCE and consent for MCP clients";
    const metadata = pageMetadata({ title: long, description: "D", path: "/blog/x" });
    assert.deepEqual(metadata.title, { absolute: long });
    assert.equal((metadata.twitter as { title?: string }).title, long);
  });

  test("an absolute title is used as it is", () => {
    const metadata = pageMetadata({ absoluteTitle: "Contact Jatin Madan: AI security and Entra identity", description: "D", path: "/contact" });
    assert.deepEqual(metadata.title, { absolute: "Contact Jatin Madan: AI security and Entra identity" });
  });

  test("every branded title fits", () => {
    for (const title of [
      "Writing: AI security, identity and governance",
      "Editorial standards",
      "Microsoft Ignite 2026 coverage",
      "Microsoft Ignite 2026 announcements tracker",
      ...TOPICS.map((topic) => topic.metaTitle),
    ]) {
      assert.ok(fullPageTitle(title).length <= TITLE_MAX, title);
      assert.ok(fullPageTitle(title).endsWith(" · Jatin Madan"), title);
    }
  });
});
