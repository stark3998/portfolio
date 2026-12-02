/**
 * The site-wide JSON-LD: one Person and one WebSite with stable @ids, /about's ProfilePage
 * pointing at that Person, and escaping that keeps every value inside its script element.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  getArticleSchema,
  getBreadcrumbSchema,
  getCollectionPageSchema,
  getProfilePageSchema,
  getSiteGraph,
  getWebPageSchema,
  personId,
  serializeJsonLd,
  websiteId,
} from "../src/lib/structuredData.ts";
import {
  CERTIFICATIONS,
  EDUCATION,
  PROFILE_PAGE_CREATED,
  PROFILE_UPDATED,
  SITE_URL,
  SOCIAL_PROFILES,
  isActive,
} from "../src/lib/profile.ts";

type Node = Record<string, unknown>;

describe("site graph", () => {
  const graph = getSiteGraph() as { "@graph": Node[] };
  const website = graph["@graph"].find((node) => node["@type"] === "WebSite") as Node;
  const person = graph["@graph"].find((node) => node["@type"] === "Person") as Node;

  test("has a Person and a WebSite with stable ids", () => {
    assert.equal(person["@id"], `${SITE_URL}/#person`);
    assert.equal(website["@id"], `${SITE_URL}/#website`);
    assert.deepEqual(website.publisher, { "@id": personId() });
  });

  test("the Person has no image until a real photo is passed: never the social card", () => {
    assert.equal(person.image, undefined);
    assert.equal(JSON.stringify(graph).includes("og-image"), false);
    const photo = `${SITE_URL}/photo.jpg`;
    const withPhoto = (getSiteGraph(SITE_URL, photo) as { "@graph": Node[] })["@graph"].find(
      (node) => node["@type"] === "Person"
    ) as Node;
    assert.equal(withPhoto.image, photo);
  });

  test("the Person carries the profile facts", () => {
    assert.equal(person.name, "Jatin Madan");
    assert.deepEqual(person.jobTitle, ["Engineering Manager 2", "Enterprise AI Program Architect"]);
    assert.deepEqual(person.worksFor, { "@type": "Organization", name: "Deloitte" });
    assert.deepEqual(
      (person.alumniOf as Node[]).map((school) => school.name),
      EDUCATION.map((item) => item.institution)
    );
    // Only current certifications are credentials the person holds.
    const current = CERTIFICATIONS.filter((cert) => isActive(cert));
    assert.deepEqual(
      (person.hasCredential as Node[]).map((credential) => credential.name),
      current.map((cert) => cert.title)
    );
    assert.ok(!(person.hasCredential as Node[]).some((credential) => credential.name === "Azure Solutions Architect Expert"));
    assert.ok((person.knowsAbout as string[]).includes("Microsoft Entra ID"));
  });

  test("the site and the person name the editorial standards as their publishing principles", () => {
    assert.equal(website.publishingPrinciples, `${SITE_URL}/editorial`);
    assert.equal(person.publishingPrinciples, `${SITE_URL}/editorial`);
  });

  test("sameAs lists only the profiles the site links to", () => {
    assert.deepEqual(
      person.sameAs,
      SOCIAL_PROFILES.map((profile) => profile.href)
    );
    assert.ok((person.sameAs as string[]).some((url) => url.includes("linkedin.com/in/")));
    assert.ok((person.sameAs as string[]).some((url) => url.includes("github.com/")));
  });
});

describe("page schemas", () => {
  test("/about is the ProfilePage of the Person, dated", () => {
    const page = getProfilePageSchema({ name: "About Jatin Madan", description: "About" });
    assert.equal(page["@type"], "ProfilePage");
    assert.equal(page["@id"], `${SITE_URL}/about#profilepage`);
    assert.equal(page.url, `${SITE_URL}/about`);
    assert.equal((page.mainEntity as Node)["@id"], personId());
    assert.deepEqual(page.isPartOf, { "@id": websiteId() });
    // Google's ProfilePage takes DateTimes: a bare date is "Invalid datetime value" in Search Console.
    const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
    assert.match(String(page.dateCreated), dateTime);
    assert.match(String(page.dateModified), dateTime);
    assert.ok(String(page.dateCreated) <= String(page.dateModified));
  });

  test("the profile dates are recorded as date-times with a time zone, never bare dates", () => {
    for (const value of [PROFILE_PAGE_CREATED, PROFILE_UPDATED]) {
      assert.match(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/u, value);
      assert.ok(!Number.isNaN(Date.parse(value)), value);
    }
  });

  test("the home page is a WebPage about the same Person, not a profile page", () => {
    const page = getWebPageSchema({ path: "/", name: "Jatin Madan", description: "Home", aboutPerson: true });
    assert.equal(page["@type"], "WebPage");
    assert.deepEqual(page.about, { "@id": personId() });
    assert.equal(getWebPageSchema({ path: "/editorial", name: "E", description: "D" }).about, undefined);
  });

  test("hubs are CollectionPages with their items and their subject", () => {
    const hub = getCollectionPageSchema(
      SITE_URL,
      "/topics/identity",
      "Identity",
      "Entra",
      [{ title: "A post", url: `${SITE_URL}/blog/a-post` }],
      "Identity",
    );
    assert.equal(hub["@type"], "CollectionPage");
    assert.equal(hub.url, `${SITE_URL}/topics/identity`);
    assert.deepEqual(hub.about, { "@type": "Thing", name: "Identity" });
    const list = hub.mainEntity as Node;
    assert.equal((list.itemListElement as Node[])[0].url, `${SITE_URL}/blog/a-post`);
  });

  test("the person's page is /about, wherever the Person appears", () => {
    const graph = getSiteGraph() as { "@graph": Node[] };
    const person = graph["@graph"].find((node) => node["@type"] === "Person") as Node;
    assert.equal(person.url, `${SITE_URL}/about`);
    const article = getArticleSchema({ baseUrl: SITE_URL, slug: "a", title: "A", description: "D", datePublished: "2026-11-20T15:00:00Z" });
    assert.equal((article.author as Node).url, `${SITE_URL}/about`);
    assert.equal((article.author as Node)["@id"], personId());
  });

  test("a post names its illustration (not its social card), its hub, its sources' publishers and dates, and its corrections", () => {
    const article = getArticleSchema({
      baseUrl: SITE_URL,
      slug: "a-post",
      title: "A post",
      description: "D",
      datePublished: "2026-11-20T15:00:00Z",
      dateModified: "2026-11-24T09:30:00Z",
      imageUrl: `${SITE_URL}/blog-media/a-post/og-0123456789ab.png`,
      hero: { url: "/blog-media/a-post/hero-0123456789ab.webp", width: 1536, height: 1024 },
      citations: [
        { title: "Agent ID", url: "https://learn.microsoft.com/en-us/entra/agent-id/", publisher: "Microsoft", date: "2026-11" },
        { title: "Notes", url: "https://example.com/notes" },
      ],
      corrections: [{ date: "2026-11-24", note: "Clarified the token lifetime." }],
      hubPath: "/topics/identity",
    });
    assert.equal(article["@id"], `${SITE_URL}/blog/a-post#article`);
    const hero = { "@type": "ImageObject", url: `${SITE_URL}/blog-media/a-post/hero-0123456789ab.webp`, width: 1536, height: 1024 };
    // The social card is text: it stays the og:image, never an image of the BlogPosting beside the illustration.
    assert.deepEqual(article.image, [hero]);
    assert.deepEqual((article.mainEntityOfPage as Node).primaryImageOfPage, hero);
    assert.deepEqual(article.isPartOf, [{ "@id": websiteId() }, { "@id": `${SITE_URL}/topics/identity#collection` }]);
    assert.deepEqual(article.citation, [
      {
        "@type": "CreativeWork",
        name: "Agent ID",
        url: "https://learn.microsoft.com/en-us/entra/agent-id/",
        publisher: { "@type": "Organization", name: "Microsoft" },
        datePublished: "2026-11",
      },
      { "@type": "CreativeWork", name: "Notes", url: "https://example.com/notes" },
    ]);
    assert.deepEqual(article.correction, [
      { "@type": "CorrectionComment", text: "Clarified the token lifetime.", datePublished: "2026-11-24" },
    ]);
    assert.equal(article.publishingPrinciples, `${SITE_URL}/editorial`);
  });

  test("citation names drop the site suffix and a trailing ellipsis, never stop at the host, and gain a publisher from the host", () => {
    const article = getArticleSchema({
      baseUrl: SITE_URL,
      slug: "c",
      title: "C",
      description: "D",
      datePublished: "2026-11-20T15:00:00Z",
      citations: [
        { title: "What's new in Microsoft Agent 365 | Microsoft Community Hub", url: "https://techcommunity.microsoft.com/blog/x" },
        { title: "Secure an MCP server with Microsoft Entra ID - Microsoft Entra Agent ID ...", url: "https://learn.microsoft.com/a" },
        { title: "news.microsoft.com", url: "https://news.microsoft.com/events/ignite/2026/book-of-news/" },
        { title: "Register apps with a CIMD - Okta Developer", url: "https://developer.okta.com/docs/cimd" },
      ],
    });
    assert.deepEqual(
      (article.citation as Node[]).map((citation) => [citation.name, (citation.publisher as Node | undefined)?.name]),
      [
        ["What's new in Microsoft Agent 365", "Microsoft"],
        ["Secure an MCP server with Microsoft Entra ID - Microsoft Entra Agent ID", "Microsoft"],
        ["Microsoft Ignite 2026 Book of News", "Microsoft"],
        ["Register apps with a CIMD - Okta Developer", "Okta"],
      ]
    );
  });

  test("a post's hero crops lead its images (16x9, 4x3, 1x1), then the whole illustration; the social card is left out", () => {
    const media = (file: string) => `/blog-media/a-post/${file}`;
    // What Blog Writer publishes for an illustrated post (its 1x1 crop is 1024 px: it never upscales).
    const hero = { url: media("hero-0123456789abcdef.webp"), width: 1536, height: 1024 };
    const card = `${SITE_URL}/blog-media/a-post/og-0123456789abcdef.png`;
    const article = getArticleSchema({
      baseUrl: SITE_URL,
      slug: "a-post",
      title: "A post",
      description: "D",
      datePublished: "2026-11-20T15:00:00Z",
      imageUrl: card,
      hero,
      heroCrops: [
        { url: media("hero-1123456789abcdef-16x9.webp"), width: 1536, height: 864 },
        { url: media("hero-2123456789abcdef-4x3.webp"), width: 1365, height: 1024 },
        { url: media("hero-3123456789abcdef-1x1.webp"), width: 1024, height: 1024 },
      ],
    });
    const object = (url: string, width: number, height: number) => ({ "@type": "ImageObject", url: `${SITE_URL}${url}`, width, height });
    // No text-heavy image here (Google's Discover guidance): the card stays the og:image only.
    assert.deepEqual(article.image, [
      object(media("hero-1123456789abcdef-16x9.webp"), 1536, 864),
      object(media("hero-2123456789abcdef-4x3.webp"), 1365, 1024),
      object(media("hero-3123456789abcdef-1x1.webp"), 1024, 1024),
      object(hero.url, 1536, 1024),
    ]);
    // The page's image is the illustration as it shows; crops of a hero that is not shown are not
    // listed, and a post without an illustration has its card, the only image it has.
    assert.deepEqual((article.mainEntityOfPage as Node).primaryImageOfPage, object(hero.url, 1536, 1024));
    const withoutHero = getArticleSchema({
      baseUrl: SITE_URL,
      slug: "a-post",
      title: "A post",
      description: "D",
      datePublished: "2026-11-20T15:00:00Z",
      imageUrl: card,
      heroCrops: [{ url: media("hero-1123456789abcdef-16x9.webp"), width: 1536, height: 864 }],
    });
    assert.equal(withoutHero.image, card);
  });

  test("a post without a hero, hub or corrections keeps the social card and the site alone", () => {
    const article = getArticleSchema({ baseUrl: SITE_URL, slug: "b", title: "B", description: "D", datePublished: "2026-11-20T15:00:00Z" });
    assert.equal(article.image, `${SITE_URL}/og-image.png`);
    assert.deepEqual(article.isPartOf, { "@id": websiteId() });
    assert.equal(article.correction, undefined);
    assert.equal((article.mainEntityOfPage as Node).primaryImageOfPage, undefined);
  });

  test("posts stay BlogPosting (the type Google's Article rich results name)", () => {
    const article = getArticleSchema({
      baseUrl: SITE_URL,
      slug: "a-post",
      title: "A post",
      description: "D",
      datePublished: "2026-11-20T15:00:00Z",
      dateModified: "2026-11-24T09:30:00Z",
    });
    assert.equal(article["@type"], "BlogPosting");
    assert.equal(article.dateModified, "2026-11-24T09:30:00.000Z");
  });

  test("a plain page is a WebPage of the site, by its Person", () => {
    const page = getWebPageSchema({ path: "/editorial", name: "Editorial standards", description: "How" });
    assert.equal(page["@type"], "WebPage");
    assert.equal(page.url, `${SITE_URL}/editorial`);
    assert.deepEqual(page.isPartOf, { "@id": websiteId() });
    assert.deepEqual(page.author, { "@id": personId() });
  });

  test("breadcrumbs are positioned from 1", () => {
    const crumbs = getBreadcrumbSchema([
      { name: "Home", url: `${SITE_URL}/` },
      { name: "Contact", url: `${SITE_URL}/contact` },
    ]);
    assert.deepEqual(
      (crumbs.itemListElement as Node[]).map((item) => item.position),
      [1, 2]
    );
  });

  test("serialized JSON-LD cannot close its script element", () => {
    const value = { name: "</script><script>alert(1)</script> & <!-- \u2028" };
    const text = serializeJsonLd(value);
    assert.ok(!/[<>&\u2028]/.test(text));
    assert.deepEqual(JSON.parse(text), value);
  });
});
