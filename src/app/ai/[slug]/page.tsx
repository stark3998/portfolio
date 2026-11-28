import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getRepoArtifact, getRepoArtifacts } from "@/lib/content";
import { getFtdAsset, isNativeFtd } from "@/lib/ftd";
import { ArtifactViewer } from "@/components/ArtifactViewer";
import { NativeArtifact } from "@/components/NativeArtifact";
import { JsonLd } from "@/components/JsonLd";
import { getBreadcrumbSchema, getCreativeWorkSchema } from "@/lib/structuredData";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/profile";

/** Repo artifacts only, prerendered at build time; any other slug is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getRepoArtifacts().map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = getRepoArtifact(slug);
  if (!item) {
    return { title: "Artifact not found", robots: { index: false, follow: true } };
  }

  return pageMetadata({
    title: item.title,
    description: item.excerpt || `${item.title}: an interactive AI artifact by Jatin Madan.`,
    path: `/ai/${slug}`,
    keywords: item.tags,
    article: { publishedTime: item.publishedAt, modifiedTime: item.updatedAt, tags: item.tags },
  });
}

export default async function ArtifactPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = getRepoArtifact(slug);

  if (!item || item.type !== "artifact") {
    notFound();
  }

  const creativeWorkSchema = getCreativeWorkSchema(
    SITE_URL,
    slug,
    item.title,
    item.excerpt || "Interactive AI artifact",
    item.publishedAt,
    item.tags,
  );

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: "AI", url: `${SITE_URL}/ai` },
    { name: item.title, url: `${SITE_URL}/ai/${slug}` },
  ]);

  const ftdAsset = isNativeFtd(slug) ? getFtdAsset(slug) : null;

  return (
    <>
      <JsonLd data={creativeWorkSchema} />
      <JsonLd data={breadcrumbSchema} />
      {ftdAsset ? (
        <NativeArtifact
          title={item.title}
          description={item.excerpt}
          css={ftdAsset.css}
          html={ftdAsset.html}
          js={ftdAsset.js}
          cite={ftdAsset.cite}
          src={item.artifactUrl}
        />
      ) : (
        <ArtifactViewer title={item.title} description={item.excerpt} src={item.artifactUrl} html={item.htmlContent} />
      )}
    </>
  );
}
