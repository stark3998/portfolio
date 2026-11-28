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
const DESCRIPTION = `How the articles on jatinmadan.com are made: drafted by an AI pipeline, checked against their sources, reviewed and approved by ${PERSON_NAME}, and corrected.`;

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
                Articles are researched and written by Blog Writer, an AI pipeline I built and run. From a topic and
                notes I approve, AI models gather sources (Microsoft Learn and official documentation first), outline,
                draft, critique and revise the article. Automated checks then re-fetch every cited source and test each
                claim against it.
              </p>
              <p>
                I review every article, edit it where needed and approve it before it is published. Passages about my
                own work come from notes I wrote or approved.
              </p>
              <p>
                The illustrations are made with an AI image model. They illustrate the article; the facts are in its
                text, tables and diagrams.
              </p>
            </Part>

            <Part id="sources" title="Sources are cited">
              <p>
                Every factual claim taken from a source is cited; my own experience and recommendations are written in
                the first person and are not. The numbered markers in the text lead to the article&apos;s references,
                which give each source&apos;s title and site and mark the pages on Microsoft Learn. Announcements,
                community write-ups and research add context and are cited as what they are.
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
                pipeline. They are short AI-drafted summaries without references, often of someone else&apos;s post,
                and each one says so under its title and at its end. Read them as summaries and check the source they
                are based on.
              </p>
            </Part>
          </div>
        </article>
      </div>
    </PageTransition>
  );
}
