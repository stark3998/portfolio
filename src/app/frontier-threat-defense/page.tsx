import type { Metadata } from "next";
import FtdNarrative from "@/components/FtdNarrative";
import Breadcrumbs from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PageTransition } from "@/components/PageTransition";
import { getBreadcrumbSchema, getCollectionPageSchema } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/profile";

const TITLE = "Frontier Threat Defense: defending against AI-speed attacks";
const DESCRIPTION =
  "Frontier Threat Defense: an operating model and worked example for defending the enterprise against adversaries that attack at machine speed with AI. The kill chain, and the program that stops it.";
const PATH = "/frontier-threat-defense";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH,
  keywords: [
    "Frontier Threat Defense",
    "AI security",
    "agentic AI threats",
    "AI kill chain",
    "machine-speed defense",
    "enterprise AI security program",
  ],
});

const featured = [
  { slug: "frontier-threat-defense-kill-chain", title: "The AI Attack Kill Chain" },
  { slug: "frontier-threat-defense-program-strategy", title: "The Program Strategy" },
];

export default function FrontierThreatDefensePage() {
  const collectionSchema = getCollectionPageSchema(
    SITE_URL,
    PATH,
    "Frontier Threat Defense",
    DESCRIPTION,
    featured.map((f) => ({ title: f.title, url: `${SITE_URL}/ai/${f.slug}` })),
  );

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Frontier Threat Defense", url: `${SITE_URL}${PATH}` },
  ]);

  return (
    <PageTransition>
    <div className="pb-24 pt-8 sm:pt-10">
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />
      <div className="page-container">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Frontier Threat Defense" }]} />
      </div>
      <div className="mt-8 sm:mt-10">
        <FtdNarrative />
      </div>
    </div>
    </PageTransition>
  );
}
