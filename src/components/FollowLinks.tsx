import { Icon } from "./icons";
import { RSS_PATH, X_HANDLE, socialProfile } from "@/lib/profile";

type FollowId = "linkedin" | "github" | "x" | "rss";

/** The ways to follow along, in order: LinkedIn (follow), GitHub, X and the RSS feed. */
export function followLinks(ids: readonly FollowId[] = ["linkedin", "github", "x", "rss"]) {
  return ids.map((id) => {
    if (id === "rss") return { id, label: "RSS", href: RSS_PATH, external: false } as const;
    const profile = socialProfile(id);
    const label = id === "linkedin" ? "Follow on LinkedIn" : id === "x" ? `X ${X_HANDLE}` : "GitHub";
    return { id, label, href: profile.href, external: true } as const;
  });
}

/**
 * The follow links as round icon buttons (the home hero, beside its two buttons): each named on
 * hover and for screen readers. Profiles open in a new tab; the feed opens here.
 */
export function FollowIcons({ location, className = "" }: { location: string; className?: string }) {
  return (
    <ul className={`flex items-center gap-2 ${className}`} aria-label="Follow Jatin">
      {followLinks().map((link) => {
        const name =
          link.id === "linkedin" ? "LinkedIn" : link.id === "x" ? `X ${X_HANDLE}` : link.id === "rss" ? "RSS feed" : "GitHub";
        return (
          <li key={link.id}>
            <a
              href={link.href}
              {...(link.external ? { target: "_blank", rel: "me noopener noreferrer" } : {})}
              className="icon-btn"
              title={name}
              aria-label={link.external ? `${name} (opens in a new tab)` : name}
              data-track="social"
              data-track-platform={link.id}
              data-track-location={location}
            >
              <Icon name={link.id} className="size-[1.125rem]" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The follow links as small pill buttons with their marks. Profiles open in a new tab (and say
 * so to screen readers); the feed opens here.
 */
export function FollowLinks({
  location,
  ids,
  className = "",
  primary = "linkedin",
}: {
  /** For analytics: where on the site the links are. */
  location: string;
  ids?: readonly FollowId[];
  className?: string;
  /** The link drawn as the primary button. */
  primary?: FollowId | null;
}) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {followLinks(ids).map((link) => (
        <li key={link.id}>
          <a
            href={link.href}
            {...(link.external ? { target: "_blank", rel: "me noopener noreferrer" } : {})}
            className={`btn btn-sm ${link.id === primary ? "btn-primary" : "btn-secondary"}`}
            data-track="social"
            data-track-platform={link.id}
            data-track-location={location}
          >
            <Icon name={link.id} className="size-3.5" />
            {link.label}
            {link.external ? <span className="sr-only"> (opens in a new tab)</span> : null}
          </a>
        </li>
      ))}
    </ul>
  );
}
