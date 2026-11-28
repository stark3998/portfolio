import type { CommunityResource } from "@/lib/community";
import { communityHost } from "@/lib/community";

/**
 * "Learn from the community": people and projects worth following (src/lib/community.ts). Plain,
 * followed links that open here.
 */
export function CommunityList({ resources }: { resources: readonly CommunityResource[] }) {
  if (resources.length === 0) return null;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {resources.map((resource) => (
        <li key={resource.url}>
          <article className="post-card flex h-full flex-col p-5">
            <h3 className="t-h4">
              <a href={resource.url} className="card-link card-title">
                {resource.name}
              </a>
            </h3>
            <p className="t-meta mt-0.5">{resource.by}</p>
            <p className="t-small mt-3 text-ink-muted">{resource.description}</p>
            <p className="t-meta mt-auto pt-4">{communityHost(resource.url)}</p>
          </article>
        </li>
      ))}
    </ul>
  );
}
