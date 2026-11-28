export interface PersonSchema {
  "@context": string;
  "@type": string;
  name: string;
  url: string;
  image: string;
  jobTitle: string;
  sameAs: string[];
  description: string;
  skills: string[];
}

export interface WebsiteSchema {
  "@context": string;
  "@type": string;
  name: string;
  url: string;
  description: string;
  potentialAction: {
    "@type": string;
    target: {
      "@type": string;
      urlTemplate: string;
    };
    query_input: string;
  };
}

/**
 * Serializes JSON-LD for a native <script type="application/ld+json">. JSON.stringify alone is not
 * enough: a value containing "</script>" would end the element. Escaping every "<" as \u003c keeps
 * the JSON identical and the script element closed only by its own end tag.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface ArticleSchema {
  "@context": string;
  "@type": string;
  headline: string;
  description: string;
  image: string;
  datePublished: string;
  dateModified?: string;
  keywords?: string;
  wordCount?: number;
  articleSection?: string;
  url?: string;
  citation?: Array<{ "@type": string; name: string; url: string }>;
  author: {
    "@type": string;
    name: string;
    url: string;
  };
  publisher: {
    "@type": string;
    name: string;
    logo: {
      "@type": string;
      url: string;
    };
  };
  mainEntityOfPage: {
    "@type": string;
    "@id": string;
  };
}

export function getPersonSchema(
  baseUrl: string,
  ogImageUrl: string
): PersonSchema {
  return {
    "@context": "https://schema.org/",
    "@type": "Person",
    name: "Jatin Madan",
    url: baseUrl,
    image: ogImageUrl,
    jobTitle: "Engineering Manager 2 | Enterprise AI Program Architect",
    sameAs: [
      "https://github.com/stark3998",
      "https://www.linkedin.com/in/jatin39/",
      "https://twitter.com/jatumadan",
    ],
    description:
      "Engineering Manager 2 and Enterprise AI Program Architect specializing in Microsoft Entra, enterprise AI security governance, hybrid identity, Azure security architecture, and migration accelerators",
    skills: [
      "Azure",
      "Cloud Security",
      "Entra ID",
      "Entra External ID",
      "Identity Modernization",
      "Okta Migration",
      "Azure Policy",
      "Copilot Studio",
      "Microsoft Foundry",
      "Purview",
      "Agentic AI",
      "Hybrid Identity",
      "Power BI",
      "DevSecOps",
      "Compliance",
    ],
  };
}

export function getWebsiteSchema(baseUrl: string): WebsiteSchema {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Jatin Madan - Cloud Security Portfolio",
    url: baseUrl,
    description:
      "Portfolio of Jatin Madan, Engineering Manager 2 and Enterprise AI Program Architect focused on identity modernization, enterprise AI governance, and Azure security engineering",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${baseUrl}/blog?search={search_term_string}`,
      },
      query_input: "required name=search_term_string",
    },
  };
}

export interface ArticleSchemaInput {
  baseUrl: string;
  slug: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  author?: string;
  /** Absolute URL of the post's Open Graph image. */
  imageUrl?: string;
  keywords?: string[];
  wordCount?: number;
  section?: string;
  /** The post's canonical URL when it is not its own page. */
  canonicalUrl?: string;
  citations?: Array<{ title: string; url: string }>;
}

export function getArticleSchema(input: ArticleSchemaInput): ArticleSchema {
  const { baseUrl, slug } = input;
  const pageUrl = `${baseUrl}/blog/${slug}`;
  const absolute = (url: string) => (url.startsWith("/") ? `${baseUrl}${url}` : url);
  const citations = (input.citations ?? []).map((citation) => ({
    "@type": "CreativeWork",
    name: citation.title,
    url: absolute(citation.url),
  }));
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title,
    description: input.description,
    image: input.imageUrl || `${baseUrl}/og-image.png`,
    datePublished: new Date(input.datePublished).toISOString(),
    ...(input.dateModified ? { dateModified: new Date(input.dateModified).toISOString() } : {}),
    ...(input.keywords?.length ? { keywords: input.keywords.join(", ") } : {}),
    ...(input.wordCount ? { wordCount: input.wordCount } : {}),
    ...(input.section ? { articleSection: input.section } : {}),
    ...(input.canonicalUrl && input.canonicalUrl !== pageUrl ? { url: input.canonicalUrl } : {}),
    ...(citations.length ? { citation: citations } : {}),
    author: {
      "@type": "Person",
      name: input.author ?? "Jatin Madan",
      url: baseUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "Jatin Madan",
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/og-image.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

/** BreadcrumbList JSON-LD for rich-result breadcrumb trails. */
export function getBreadcrumbSchema(items: BreadcrumbItem[]) {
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

/** CollectionPage + ItemList JSON-LD for listing pages (blog, AI). */
export function getCollectionPageSchema(
  baseUrl: string,
  path: string,
  name: string,
  description: string,
  items: { title: string; url: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: `${baseUrl}${path}`,
    isPartOf: {
      "@type": "WebSite",
      name: "Jatin Madan",
      url: baseUrl,
    },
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
  author: string = "Jatin Madan"
) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: title,
    headline: title,
    description,
    url: `${baseUrl}/ai/${slug}`,
    image: `${baseUrl}/og-image.png`,
    datePublished: new Date(date).toISOString(),
    keywords: keywords.join(", "),
    genre: "Interactive AI artifact",
    author: {
      "@type": "Person",
      name: author,
      url: baseUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "Jatin Madan",
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/og-image.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${baseUrl}/ai/${slug}`,
    },
  };
}
