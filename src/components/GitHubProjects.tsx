import { ExternalMark } from "./ExternalMark";
import { GITHUB_PROFILE_URL, type GitHubRepo } from "@/lib/github";
import { OPEN_SOURCE } from "@/lib/work";

/** Only what the list shows. READMEs stay on GitHub, out of the page payload. */
interface RepoRowData {
  name: string;
  url: string;
  language: string | null;
  stars: number;
  /** The curated line (src/lib/work.ts OPEN_SOURCE), else GitHub's description, else nothing. */
  about: string;
}

function RepoRow({ repo }: { repo: RepoRowData }) {
  return (
    <li
      className={`grid gap-1 py-4 sm:items-baseline sm:gap-6 ${
        repo.about ? "sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]" : "sm:grid-cols-[minmax(0,15rem)_auto]"
      }`}
    >
      <a
        href={repo.url}
        target="_blank"
        rel="noopener noreferrer"
        className="link-quiet t-ui inline-flex items-center font-semibold text-ink [overflow-wrap:anywhere]"
        data-track="event"
        data-track-name="github_repo_click"
        data-track-label={repo.name}
      >
        {repo.name}
        <ExternalMark />
      </a>
      {repo.about ? <p className="t-small text-ink-muted">{repo.about}</p> : null}
      <p className="t-meta flex gap-3 sm:justify-end">
        {repo.language ? <span>{repo.language}</span> : null}
        {repo.stars > 0 ? (
          <span>
            {repo.stars} star{repo.stars === 1 ? "" : "s"}
          </span>
        ) : null}
      </p>
    </li>
  );
}

/**
 * The open-source repositories, fetched from GitHub at runtime (src/lib/github.ts) and listed only
 * when they are on the allowlist (OPEN_SOURCE in src/lib/work.ts), in its order, each with its line.
 */
export default function GitHubProjects({ repos }: { repos: GitHubRepo[] }) {
  const byName = new Map(repos.map((repo) => [repo.name.toLowerCase(), repo]));
  const rows: RepoRowData[] = OPEN_SOURCE.flatMap(({ name, blurb }) => {
    const repo = byName.get(name.toLowerCase());
    if (!repo) return [];
    const description = repo.description && repo.description !== repo.name ? repo.description : "";
    return [{ name: repo.name, url: repo.url, language: repo.language, stars: repo.stars, about: blurb || description }];
  });
  if (rows.length === 0) return null;

  return (
    <div>
      <ul className="ruled-list border-y border-rule">
        {rows.map((repo) => (
          <RepoRow key={repo.name} repo={repo} />
        ))}
      </ul>

      <p className="t-ui mt-6">
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="me noopener noreferrer"
          className="link-seal inline-flex items-center"
          data-track="social"
          data-track-platform="github"
          data-track-location="open-source"
        >
          GitHub profile
          <ExternalMark />
        </a>
      </p>
    </div>
  );
}
