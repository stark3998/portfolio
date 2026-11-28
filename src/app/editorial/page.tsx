import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PageTransition } from "@/components/PageTransition";
import { EDITORIAL_PATH, EDITORIAL_UPDATED } from "@/lib/editorial";
import { formatPostDate } from "@/lib/post-display";
import { EMAIL, PERSON_NAME, SITE_URL } from "@/lib/profile";
import { pageMetadata } from "@/lib/seo";
import { getBreadcrumbSchema, getWebPageSchema } from "@/lib/structuredData";

const TITLE = "Editorial standards";
const DESCRIPTION = `How ${PERSON_NAME} researches, checks, corrects and credits the articles on this site: AI-assisted drafts, checked against Microsoft Learn and official documentation, approved before publishing, with every claim cited.`;

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: EDITORIAL_PATH });

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-rule pt-8 sm:pt-10">
      <h2 id={`${id}-title`} className="t-h3">
        {title}
      </h2>
      <div className="mt-4 grid gap-4 text-[1.0625rem] leading-[1.7]">{children}</div>
    </section>
  );
}

/**
 * The editorial standards: how articles are made, sourced, corrected and credited, in plain
 * language and without claims the site cannot back. Prerendered.
 */
export default function EditorialPage() {
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: TITLE, url: `${SITE_URL}${EDITORIAL_PATH}` },
  ]);

  return (
    <PageTransition>
      <JsonLd data={getWebPageSchema({ path: EDITORIAL_PATH, name: TITLE, description: DESCRIPTION })} />
      <JsonLd data={breadcrumbSchema} />
      <div className="page-container pb-24 pt-8 sm:pt-10">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: TITLE }]} />
        <article className="mt-10 max-w-[42rem] sm:mt-14">
          <header>
            <h1 className="t-h1">{TITLE}</h1>
            <p className="t-lede mt-5 text-ink-muted">
              How the articles on this site are researched, checked, corrected and credited.
            </p>
            <p className="t-meta mt-4">
              Updated <time dateTime={EDITORIAL_UPDATED}>{formatPostDate(`${EDITORIAL_UPDATED}T00:00:00Z`, "long")}</time>
            </p>
          </header>

          <div className="mt-12 grid gap-10">
            <Part id="how" title="How an article is made">
              <p>
                I research and draft articles with AI assistance. Each draft is then checked against primary sources,
                Microsoft Learn and official product documentation first, and I approve every article before it is
                published.
              </p>
              <p>
                The illustrations are made with an AI image model. They illustrate the article; the facts are in its
                text, tables and diagrams.
              </p>
            </Part>

            <Part id="sources" title="Every claim is cited">
              <p>
                Every claim in an article is cited. The numbered markers in the text lead to the article&apos;s
                references, which give each source&apos;s title and site and mark the pages on Microsoft Learn.
                Announcements, community write-ups and research add context and are cited as what they are.
              </p>
            </Part>

            <Part id="corrections" title="Corrections are dated">
              <p>
                When an article gets something wrong, I fix it and add a dated note at the end of the article that says
                what changed. An article that only gains new information shows an &ldquo;Updated&rdquo; date next to the
                day it was published.
              </p>
              <p>
                To report an error, use the &ldquo;Report an error&rdquo; link at the end of any article, or email{" "}
                <a href={`mailto:${EMAIL}`} className="link font-semibold">
                  {EMAIL}
                </a>{" "}
                with the article&apos;s address and the source that shows the mistake.
              </p>
            </Part>

            <Part id="credit" title="Community work is credited">
              <p>
                When an article builds on someone else&apos;s work, it names them and links to it, with a plain link. The
                people and projects I learn from are listed on the{" "}
                <Link href="/about#community" className="link font-semibold">
                  About page
                </Link>
                , and each topic page links a few of them.
              </p>
            </Part>

            <Part id="older-posts" title="Older posts">
              <p>
                The posts published before these standards were drafted by an earlier, more automated version of the
                pipeline. They are short summaries without references, and each one says so at its end. Read them as
                summaries and check the source they are based on.
              </p>
            </Part>
          </div>
        </article>
      </div>
    </PageTransition>
  );
}
