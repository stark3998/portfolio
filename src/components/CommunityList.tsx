import type { CommunityResource } from "@/lib/community";
import { COMMUNITY_GROUPS, communityHost, communityIn } from "@/lib/community";

/**
 * Community credit (src/lib/community.ts): each entry names the work and who made it, says in a
 * line what it covers, and links it with a plain, followed link that opens here. Clicks report an
 * outbound_click with the destination's host, so the traffic sent to the people credited can be
 * seen.
 */
function CommunityEntry({ resource }: { resource: CommunityResource }) {
  const host = communityHost(resource.url);
  return (
    <li className="border-t border-rule py-4">
      <p className="text-[1rem] font-semibold leading-snug text-ink">
        <a
          href={resource.url}
          className="link-quiet [overflow-wrap:anywhere]"
          data-track="event"
          data-track-name="outbound_click"
          data-track-label={host}
        >
          {resource.name}
        </a>
      </p>
      <p className="t-meta mt-1">
        {resource.author ? (
          <>
            {resource.author}
            <span aria-hidden="true" className="px-1.5 text-rule-strong">
              ·
            </span>
          </>
        ) : null}
        <span className="[overflow-wrap:anywhere]">{host}</span>
      </p>
      <p className="t-small mt-1.5 text-ink-muted">{resource.description}</p>
    </li>
  );
}

/** A few resources, as on a topic hub's "From the community". */
export function CommunityList({ resources }: { resources: readonly CommunityResource[] }) {
  if (resources.length === 0) return null;
  return (
    <ul className="grid gap-x-10 md:grid-cols-2">
      {resources.map((resource) => (
        <CommunityEntry key={resource.url} resource={resource} />
      ))}
    </ul>
  );
}

/** Everything, grouped (/about). */
export function CommunityDirectory({ headingLevel = 3 }: { headingLevel?: 3 | 4 }) {
  const Heading = headingLevel === 4 ? "h4" : "h3";
  return (
    <div className="grid gap-10">
      {COMMUNITY_GROUPS.map((group) => {
        const resources = communityIn(group.id);
        if (resources.length === 0) return null;
        return (
          // A group inside /about's "Learn from the community" part: a heading, not a landmark of its own.
          <div key={group.id}>
            <Heading id={`community-${group.id}`} className="t-h4">
              {group.title}
            </Heading>
            <div className="mt-3">
              <CommunityList resources={resources} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
