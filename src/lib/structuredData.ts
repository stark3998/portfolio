import {
  CERTIFICATIONS,
  EDUCATION,
  EMPLOYER,
  JOB_TITLES,
  KNOWS_ABOUT,
  LOCATION,
  PERSON_NAME,
  PROFILE_PAGE_CREATED,
  PROFILE_UPDATED,
  SITE_URL,
  SOCIAL_PROFILES,
  isActive,
} from "./profile.ts";
import { publisherFromUrl, sourceTitle } from "./sources.ts";

/**
 * schema.org JSON-LD for the site. One Person (`<site>/#person`) and one
 * WebSite (`<site>/#website`) are emitted on every page by the root layout;
 * pages reference them by @id (ProfilePage on /about, about on the home
 * page, author and publisher on articles and artifacts, isPartOf on
 * collections).
 */

type JsonLdNode = Record<string, unknown>;

/** The editorial standards page (src/app/editorial/page.tsx): the site's publishing principles. */
export function editorialUrl(baseUrl: string = SITE_URL): string {
  return `${baseUrl}/editorial`;
}

export function personId(baseUrl: string = SITE_URL): string {
  return `${baseUrl}/#person`;
}

export function websiteId(baseUrl: string = SITE_URL): string {
  return `${baseUrl}/#website`;
}

/**
 * The page that identifies the person: /about (Google's Article documentation asks for author.url
 * to be "a web page that uniquely identifies the author").
 */
export function personUrl(baseUrl: string = SITE_URL): string {
  return `${baseUrl}/about`;
}

/** A reference to the site's Person, with enough inline data to stand on its own. */
function personRef(baseUrl: string) {
  return { "@type": "Person", "@id": personId(baseUrl), name: PERSON_NAME, url: personUrl(baseUrl) };
}

/**
 * Serializes JSON-LD for a native <script type="application/ld+json">. JSON.stringify alone is not
 * enough: a value containing "</script>" would end the element. Escaping every "<" (and ">", "&"
 * and the JavaScript line separators, for good measure) keeps the JSON identical and the script
 * element closed only by its own end tag.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const PERSON_DESCRIPTION =
  `${JOB_TITLES.join(" and ")} at ${EMPLOYER}, working on enterprise AI security and governance, ` +
  "Microsoft Entra identity modernization, cloud security architecture, and agentic systems.";

/**
 * The site's Person. `imageUrl` must be a photo of the person: without one the Person has no image,
 * because the social card (a text graphic) would stand in for a face in profile and author features.
 */
export function getPersonSchema(baseUrl: string = SITE_URL, imageUrl?: string): JsonLdNode {
  return {
    "@type": "Person",
    "@id": personId(baseUrl),
    name: PERSON_NAME,
    givenName: "Jatin",
    familyName: "Madan",
    url: personUrl(baseUrl),
    ...(imageUrl ? { image: imageUrl } : {}),
    description: PERSON_DESCRIPTION,
    jobTitle: [...JOB_TITLES],
    worksFor: { "@type": "Organization", name: EMPLOYER },
    alumniOf: EDUCATION.map((item) => ({ "@type": "CollegeOrUniversity", name: item.institution })),
    homeLocation: {
      "@type": "Place",
      name: LOCATION.label,
      address: {
        "@type": "PostalAddress",
        addressLocality: LOCATION.locality,
        addressRegion: LOCATION.region,
        addressCountry: LOCATION.country,
      },
    },
    knowsAbout: [...KNOWS_ABOUT],
    // Only what is current: an expired certification is not a credential the person holds.
    hasCredential: CERTIFICATIONS.filter((cert) => isActive(cert)).map((cert) => ({
      "@type": "EducationalOccupationalCredential",
      name: cert.title,
      credentialCategory: "certification",
      url: cert.url,
    })),
    sameAs: SOCIAL_PROFILES.map((profile) => profile.href),
    publishingPrinciples: editorialUrl(baseUrl),
  };
}

export function getWebsiteSchema(baseUrl: string = SITE_URL): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": websiteId(baseUrl),
    url: `${baseUrl}/`,
    name: PERSON_NAME,
    alternateName: new URL(baseUrl).hostname,
    description: `Writing and work by ${PERSON_NAME} on enterprise AI security and governance, Microsoft Entra identity modernization, and cloud security architecture.`,
    inLanguage: "en-US",
    publisher: { "@id": personId(baseUrl) },
    author: { "@id": personId(baseUrl) },
    publishingPrinciples: editorialUrl(baseUrl),
  };
}

/** The WebSite and Person nodes as one graph, for the root layout. */
export function getSiteGraph(baseUrl: string = SITE_URL, imageUrl?: string): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@graph": [getWebsiteSchema(baseUrl), getPersonSchema(baseUrl, imageUrl)],
  };
}

/**
 * /about is the profile page: a ProfilePage whose main entity is the site's Person, dated (Google's
 * profile-page features read it there; the home page, a hub of work and writing, is not one).
 */
export function getProfilePageSchema(input: {
  baseUrl?: string;
  name: string;
  description: string;
  dateCreated?: string;
  dateModified?: string;
}): JsonLdNode {
  const baseUrl = input.baseUrl ?? SITE_URL;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${baseUrl}/about#profilepage`,
    url: `${baseUrl}/about`,
    name: input.name,
    description: input.description,
    inLanguage: "en-US",
    // Full ISO 8601 date-times: Google's ProfilePage rejects a bare date ("Invalid datetime value").
    dateCreated: new Date(input.dateCreated ?? PROFILE_PAGE_CREATED).toISOString(),
    dateModified: new Date(input.dateModified ?? PROFILE_UPDATED).toISOString(),
    isPartOf: { "@id": websiteId(baseUrl) },
    mainEntity: personRef(baseUrl),
    about: { "@id": personId(baseUrl) },
  };
}

/**
 * A plain page of the site: a WebPage by the site's Person (the editorial standards), or about them
 * (the home page, `aboutPerson`).
 */
export function getWebPageSchema(input: {
  baseUrl?: string;
  path: string;
  name: string;
  description: string;
  aboutPerson?: boolean;
}): JsonLdNode {
  const baseUrl = input.baseUrl ?? SITE_URL;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${baseUrl}${input.path}#webpage`,
    url: `${baseUrl}${input.path}`,
    name: input.name,
    description: input.description,
    inLanguage: "en-US",
    isPartOf: { "@id": websiteId(baseUrl) },
    author: { "@id": personId(baseUrl) },
    ...(input.aboutPerson ? { about: { "@id": personId(baseUrl) } } : {}),
  };
}

export interface ArticleImage {
  /** Site-relative or absolute. */
  url: string;
  width: number;
  height: number;
}

export interface ArticleSchemaInput {
  baseUrl: string;
  slug: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  author?: string;
  /**
   * Absolute URL of the post's Open Graph image: the BlogPosting's image only for a post without a
   * hero illustration (a title card is text).
   */
  imageUrl?: string;
  /** The post's hero illustration, when it has a real one (not its title card). */
  hero?: ArticleImage;
  /**
   * Aspect-ratio crops of the hero, 16x9, 4x3 then 1x1 (blog-normalize.ts imageSets): the shapes
   * Google's article and Discover thumbnails take. Listed only with the hero.
   */
  heroCrops?: ArticleImage[];
  keywords?: string[];
  wordCount?: number;
  section?: string;
  /** The post's canonical URL when it is not its own page. */
  canonicalUrl?: string;
  citations?: Array<{ title: string; url: string; publisher?: string; date?: string }>;
  /** Dated correction notes (YYYY-MM-DD), oldest first. */
  corrections?: Array<{ date: string; note: string }>;
  /** The path of the topic hub the post is filed under: /topics/<pillar>. */
  hubPath?: string;
}

/** The @id of a post's BlogPosting node. */
export function articleId(baseUrl: string, slug: string): string {
  return `${baseUrl}/blog/${slug}#article`;
}

export function getArticleSchema(input: ArticleSchemaInput): JsonLdNode {
  const { baseUrl, slug } = input;
  const pageUrl = `${baseUrl}/blog/${slug}`;
  const absolute = (url: string) => (url.startsWith("/") ? `${baseUrl}${url}` : url);
  const citations = (input.citations ?? []).map((citation) => {
    const url = absolute(citation.url);
    const publisher = citation.publisher ?? publisherFromUrl(url);
    return {
      "@type": "CreativeWork",
      name: sourceTitle(citation.title, url),
      url,
      ...(publisher ? { publisher: { "@type": "Organization", name: publisher } } : {}),
      ...(citation.date ? { datePublished: citation.date } : {}),
    };
  });
  const corrections = (input.corrections ?? []).map((correction) => ({
    "@type": "CorrectionComment",
    text: correction.note,
    datePublished: correction.date,
  }));
  const imageObject = (image: ArticleImage) => ({
    "@type": "ImageObject",
    url: absolute(image.url),
    width: image.width,
    height: image.height,
  });
  const hero = input.hero ? imageObject(input.hero) : undefined;
  const crops = hero ? (input.heroCrops ?? []).map(imageObject) : [];
  const card = input.imageUrl || `${baseUrl}/og-image.png`;
  const author =
    !input.author || input.author === PERSON_NAME ? personRef(baseUrl) : { "@type": "Person", name: input.author };
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": articleId(baseUrl, slug),
    headline: input.title,
    description: input.description,
    // The illustration's crops (16:9, 4:3, 1:1: the shapes search results show), then the whole
    // image. Not the social card: it is text, and Google asks for no text-heavy images here
    // (Discover); it stays the og:image. A post without an illustration has only the card.
    image: hero ? [...crops, hero] : card,
    datePublished: new Date(input.datePublished).toISOString(),
    ...(input.dateModified ? { dateModified: new Date(input.dateModified).toISOString() } : {}),
    ...(input.keywords?.length ? { keywords: input.keywords.join(", ") } : {}),
    ...(input.wordCount ? { wordCount: input.wordCount } : {}),
    ...(input.section ? { articleSection: input.section } : {}),
    ...(input.canonicalUrl && input.canonicalUrl !== pageUrl ? { url: input.canonicalUrl } : {}),
    ...(citations.length ? { citation: citations } : {}),
    ...(corrections.length ? { correction: corrections } : {}),
    inLanguage: "en-US",
    author,
    publisher: personRef(baseUrl),
    publishingPrinciples: editorialUrl(baseUrl),
    isPartOf: input.hubPath
      ? [{ "@id": websiteId(baseUrl) }, { "@id": `${baseUrl}${input.hubPath}#collection` }]
      : { "@id": websiteId(baseUrl) },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
      ...(hero ? { primaryImageOfPage: hero } : {}),
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

/** BreadcrumbList JSON-LD for rich-result breadcrumb trails. */
export function getBreadcrumbSchema(items: BreadcrumbItem[]): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * CollectionPage + ItemList JSON-LD for listing pages (blog, topic hubs, Ignite 2026, work, AI).
 * `about` names the subject of a hub, with the entity it is (sameAs) when known; `dateModified` is
 * when the listing last changed.
 */
export function getCollectionPageSchema(
  baseUrl: string,
  path: string,
  name: string,
  description: string,
  items: { title: string; url: string }[],
  about?: string | { name: string; sameAs?: string },
  dateModified?: Date,
): JsonLdNode {
  const subject = typeof about === "string" ? { name: about } : about;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${baseUrl}${path}#collection`,
    name,
    description,
    url: `${baseUrl}${path}`,
    inLanguage: "en-US",
    ...(subject ? { about: { "@type": "Thing", name: subject.name, ...(subject.sameAs ? { sameAs: subject.sameAs } : {}) } } : {}),
    ...(dateModified ? { dateModified: dateModified.toISOString() } : {}),
    isPartOf: { "@id": websiteId(baseUrl) },
    author: { "@id": personId(baseUrl) },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.title,
        url: item.url,
      })),
    },
  };
}

/** CreativeWork JSON-LD for interactive AI artifacts. */
export function getCreativeWorkSchema(
  baseUrl: string,
  slug: string,
  title: string,
  description: string,
  date: string,
  keywords: string[] = [],
  author: string = PERSON_NAME,
): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: title,
    headline: title,
    description,
    url: `${baseUrl}/ai/${slug}`,
    image: `${baseUrl}/og-image.png`,
    datePublished: new Date(date).toISOString(),
    ...(keywords.length ? { keywords: keywords.join(", ") } : {}),
    genre: "Interactive AI artifact",
    inLanguage: "en-US",
    author: author === PERSON_NAME ? personRef(baseUrl) : { "@type": "Person", name: author },
    publisher: personRef(baseUrl),
    isPartOf: { "@id": websiteId(baseUrl) },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${baseUrl}/ai/${slug}`,
    },
  };
}
