import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { ExternalMark } from "@/components/ExternalMark";
import GitHubProjects from "@/components/GitHubProjects";
import { JsonLd } from "@/components/JsonLd";
import { Morph } from "@/components/Morph";
import { PageTransition } from "@/components/PageTransition";
import { WorkShot } from "@/components/WorkShot";
import { fetchGitHubRepos } from "@/lib/github";
import { pageMetadata } from "@/lib/seo";
import { getBreadcrumbSchema, getCollectionPageSchema } from "@/lib/structuredData";
import { SITE_URL } from "@/lib/profile";
import { topic } from "@/lib/topics";
import { WORK, type WorkItem } from "@/lib/work";

const TITLE = "Work: apps built on Azure for Entra identity and AI agents";
const DESCRIPTION =
  "Three apps Jatin Madan built and runs on Azure Container Apps: RoadTrip Copilot, a trip planner watched by AI agents; Entra Permissions Analyzer, least privilege for Microsoft Entra ID; and a hands-on lab for Entra External ID Native Auth.";

export const metadata: Metadata = pageMetadata({ title: "Work", description: DESCRIPTION, path: "/work" });

/** The GitHub list is read at runtime (cached for 6 hours, src/lib/github.ts). */
export const dynamic = "force-dynamic";

function WorkSection({ item, first }: { item: WorkItem; first: boolean }) {
  const titleId = `${item.id}-title`;
  return (
    <section id={item.id} aria-labelledby={titleId} className="scroll-mt-24 border-t border-rule pt-12 first:border-t-0 first:pt-0 sm:pt-16">
      <WorkShot item={item} sizes="(min-width: 1200px) 1100px, calc(100vw - 2.5rem)" eager={first} reveal={!first} />

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Morph kind="work" part="title" id={item.id}>
              <h2 id={titleId} className="t-h2">
                {item.name}
              </h2>
            </Morph>
            {item.status ? <span className="tag tag-seal">{item.status}</span> : null}
          </div>
          <p className="t-lede mt-4 text-ink-muted">{item.tagline}</p>
          <div className="mt-6 grid gap-4">
            {item.story.map((paragraph) => (
              <p key={paragraph} className="measure">
                {paragraph}
              </p>
            ))}
          </div>
          <p className="t-ui mt-8 flex flex-wrap gap-3">
            <a
              href={item.url}
              target="_blank"
              rel="noopener"
              className="btn btn-primary"
              data-track="event"
              data-track-name="work_visit"
              data-track-label={item.id}
            >
              {item.status ? "Open the app" : "Visit the site"}
              <ExternalMark />
            </a>
            {item.source ? (
              <a
                href={item.source}
                target="_blank"
                rel="noopener"
                className="btn btn-secondary"
                data-track="event"
                data-track-name="work_source"
                data-track-label={item.id}
              >
                Source on GitHub
                <ExternalMark />
              </a>
            ) : null}
          </p>
        </div>

        <div className="grid content-start gap-8 lg:col-span-5">
          {item.status ? (
            <div>
              <h3 className="t-h4">Access</h3>
              <p className="t-small mt-2 text-ink-muted">{item.status}, by invitation. The source is private.</p>
            </div>
          ) : null}
          <div>
            <h3 className="t-h4">Built with</h3>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {item.stack.map((tech) => (
                <li key={tech} className="tag">
                  {tech}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="t-h4">Writing on the topic</h3>
            <ul className="t-ui mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {item.topics.map((id) => (
                <li key={id}>
                  <Link href={`/topics/${id}`} className="link-seal inline-flex min-h-11 items-center">
                    {topic(id).name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function WorkPage() {
  const showcased = new Set(WORK.flatMap((item) => (item.source ? [item.source.toLowerCase()] : [])));
  const repos = (await fetchGitHubRepos()).filter((repo) => !showcased.has(repo.url.toLowerCase()));

  const collectionSchema = getCollectionPageSchema(
    SITE_URL,
    "/work",
    TITLE,
    DESCRIPTION,
    WORK.map((item) => ({ title: item.name, url: `${SITE_URL}/work#${item.id}` })),
  );
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Work", url: `${SITE_URL}/work` },
  ]);

  return (
    <PageTransition>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />
      <div className="page-container pb-24 pt-8 sm:pt-10">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Work" }]} />
        <header className="mt-10 max-w-3xl sm:mt-14">
          <h1 className="t-h1">Work</h1>
          <p className="t-lede mt-5 text-ink-muted">
            Three apps I built and run on Azure Container Apps: a trip planner watched by AI agents, a least-privilege
            analyzer for Microsoft Entra ID, and a hands-on lab for Entra External ID.
          </p>
        </header>

        <div className="mt-14 grid gap-16 sm:mt-16 sm:gap-24">
          {WORK.map((item, index) => (
            <WorkSection key={item.id} item={item} first={index === 0} />
          ))}
        </div>

        {repos.length > 0 ? (
          <section aria-labelledby="open-source-title" className="mt-24 border-t border-rule pt-16 sm:mt-32">
            <div className="max-w-2xl">
              <h2 id="open-source-title" className="t-h2">
                Open source
              </h2>
              <p className="mt-3 text-ink-muted">
                Personal projects, experiments and open-source work on GitHub, across security, AI agents and the web.
              </p>
            </div>
            <div className="mt-8">
              <GitHubProjects repos={repos} />
            </div>
          </section>
        ) : null}
      </div>
    </PageTransition>
  );
}
