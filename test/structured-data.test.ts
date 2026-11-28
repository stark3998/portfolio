/**
 * The site-wide JSON-LD: one Person and one WebSite with stable @ids, the home page's ProfilePage
 * pointing at that Person, and escaping that keeps every value inside its script element.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  getAboutPageSchema,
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
import { CERTIFICATIONS, EDUCATION, SITE_URL, SOCIAL_PROFILES } from "../src/lib/profile.ts";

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

  test("the Person carries the profile facts", () => {
    assert.equal(person.name, "Jatin Madan");
    assert.deepEqual(person.jobTitle, ["Engineering Manager 2", "Enterprise AI Program Architect"]);
    assert.deepEqual(person.worksFor, { "@type": "Organization", name: "Deloitte" });
    assert.deepEqual(
      (person.alumniOf as Node[]).map((school) => school.name),
      EDUCATION.map((item) => item.institution)
    );
    assert.equal((person.hasCredential as Node[]).length, CERTIFICATIONS.length);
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
  test("the home page is a ProfilePage about the Person", () => {
    const page = getProfilePageSchema({ name: "Jatin Madan", description: "Profile" });
    assert.equal(page["@type"], "ProfilePage");
    assert.equal((page.mainEntity as Node)["@id"], personId());
    assert.deepEqual(page.isPartOf, { "@id": websiteId() });
  });

  test("/about is an AboutPage about the same Person", () => {
    const page = getAboutPageSchema({ name: "About Jatin Madan", description: "About" });
    assert.equal(page["@type"], "AboutPage");
    assert.equal(page.url, `${SITE_URL}/about`);
    assert.equal((page.mainEntity as Node)["@id"], personId());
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
