import { ExternalMark } from "./ExternalMark";
import { GITHUB_PROFILE_URL, type GitHubRepo } from "@/lib/github";

// Actively maintained repositories to surface first, in priority order.
const HIGHLIGHTED_REPOS = [
  "Security-Agents-MS",
  "Entra-Security-Analytics",
  "Agents-Log-Monitor",
  "Personal-Outlook-Agent",
  "agent-skills-sync",
  "Postman-API-Collections",
];

/** Only what the list shows. READMEs stay on GitHub, out of the page payload. */
type RepoSummary = Pick<GitHubRepo, "name" | "description" | "url" | "language" | "stars">;

function RepoRow({ repo }: { repo: RepoSummary }) {
  return (
    <li className="grid gap-1 py-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto] sm:items-baseline sm:gap-6">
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
      <p className="t-small text-ink-muted">{repo.description && repo.description !== repo.name ? repo.description : null}</p>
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

/** The open-source repositories from GitHub (fetched at runtime, src/lib/github.ts): the highlighted ones first. */
export default function GitHubProjects({ repos }: { repos: GitHubRepo[] }) {
  if (repos.length === 0) return null;

  const summaries: RepoSummary[] = repos.map(({ name, description, url, language, stars }) => ({
    name,
    description,
    url,
    language,
    stars,
  }));
  const highlighted = HIGHLIGHTED_REPOS.map((name) => summaries.find((repo) => repo.name === name)).filter(
    (repo): repo is RepoSummary => Boolean(repo),
  );
  const featured = highlighted.length > 0 ? highlighted : summaries.slice(0, 6);
  const featuredNames = new Set(featured.map((repo) => repo.name));
  const others = summaries.filter((repo) => !featuredNames.has(repo.name));

  return (
    <div>
      <ul className="ruled-list border-y border-rule">
        {featured.map((repo) => (
          <RepoRow key={repo.name} repo={repo} />
        ))}
      </ul>

      {others.length > 0 ? (
        <details className="disclosure mt-4">
          <summary>
            <span className="when-closed">Show {others.length} more repositories</span>
            <span className="when-open">Hide {others.length} repositories</span>
          </summary>
          <ul className="ruled-list mt-2 border-y border-rule">
            {others.map((repo) => (
              <RepoRow key={repo.name} repo={repo} />
            ))}
          </ul>
        </details>
      ) : null}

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
          All repositories on GitHub
          <ExternalMark />
        </a>
      </p>
    </div>
  );
}
