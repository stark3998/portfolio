/**
 * The owner's public GitHub repositories for the homepage, fetched at runtime and cached in the
 * process for 6 hours (src/lib/refreshing-cache.ts): an expired list is served while a background
 * fetch replaces it; a failed fetch keeps the last good list (or an empty list, which hides the
 * section) and is retried after 15 minutes. Nothing is fetched while `next build` prerenders.
 *
 * Unauthenticated requests are limited to 60 an hour per IP address, and a full fetch costs one
 * request per repository (READMEs). Refreshes are conditional (If-None-Match), and a 304 does not
 * count against the limit; a README that cannot be fetched keeps its last good text. GITHUB_TOKEN
 * (optional) raises the limit.
 */
import { processSingleton } from "./process-singleton.ts";
import { RefreshingCache } from "./refreshing-cache.ts";

const GITHUB_USERNAME = "stark3998";
const GITHUB_API = "https://api.github.com";

const TTL_MS = 6 * 60 * 60 * 1000;
const RETRY_AFTER_FAILURE_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const README_CONCURRENCY = 4;

export interface GitHubRepo {
  name: string;
  description: string;
  url: string;
  language: string | null;
  stars: number;
  readme: string | null;
}

interface GitHubApiRepo {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
}

function headers(): Record<string, string> {
  return {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "portfolio-site",
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
  };
}

/** A response body and the ETag GitHub sent with it, for the next conditional request. */
interface Tagged<T> {
  etag?: string;
  value: T;
}

interface Validators {
  list?: Tagged<GitHubApiRepo[]>;
  readmes: Map<string, Tagged<string | null>>;
}

function validators(): Validators {
  return processSingleton("github-validators", () => ({ readmes: new Map() }));
}

/** A GitHub API GET: never cached by Next.js (this module caches), conditional, bounded in time. */
function get(path: string, etag?: string): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    headers: { ...headers(), ...(etag ? { "If-None-Match": etag } : {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

async function fetchReadmeMarkdown(repoName: string): Promise<string | null> {
  const known = validators().readmes.get(repoName);
  try {
    const res = await get(`/repos/${GITHUB_USERNAME}/${encodeURIComponent(repoName)}/readme`, known?.etag);
    if (res.status === 304 && known) return known.value;
    if (res.status === 404) return null;
    if (!res.ok) return known?.value ?? null;
    const data = await res.json();
    const readme =
      data.content && data.encoding === "base64" ? Buffer.from(data.content, "base64").toString("utf-8") : null;
    validators().readmes.set(repoName, { etag: res.headers.get("etag") ?? undefined, value: readme });
    return readme;
  } catch {
    return known?.value ?? null;
  }
}

/** One full fetch (conditional where possible); exported for tests. */
export async function loadRepos(): Promise<GitHubRepo[]> {
  const state = validators();
  const res = await get(`/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`, state.list?.etag);
  let repos: GitHubApiRepo[];
  if (res.status === 304 && state.list) {
    repos = state.list.value;
  } else if (!res.ok) {
    throw new Error(`GitHub API responded with ${res.status}`);
  } else {
    repos = await res.json();
    state.list = { etag: res.headers.get("etag") ?? undefined, value: repos };
  }
  const filtered = repos.filter((r) => !r.fork && !r.archived && r.name !== GITHUB_USERNAME);

  // READMEs a few at a time, to stay friendly with the rate limit.
  const results: GitHubRepo[] = new Array(filtered.length);
  let next = 0;
  const worker = async () => {
    for (let index = next++; index < filtered.length; index = next++) {
      const repo = filtered[index];
      results[index] = {
        name: repo.name,
        description: repo.description || "",
        url: repo.html_url,
        language: repo.language,
        stars: repo.stargazers_count,
        readme: await fetchReadmeMarkdown(repo.name),
      };
    }
  };
  await Promise.all(Array.from({ length: Math.min(README_CONCURRENCY, filtered.length) }, worker));
  return results;
}

function cache(): RefreshingCache<GitHubRepo[]> {
  return processSingleton(
    "github-repos",
    () =>
      new RefreshingCache<GitHubRepo[]>({
        load: loadRepos,
        ttlMs: TTL_MS,
        retryAfterFailureMs: RETRY_AFTER_FAILURE_MS,
        serveStale: true,
        onError: (error, fallback) =>
          console.warn(
            `[github] fetching repositories failed: ${error instanceof Error ? error.message : String(error)}` +
              (fallback ? " (serving the last good list)" : "")
          ),
      })
  );
}

/** The repositories to show; an empty list when GitHub has not answered yet. */
export async function fetchGitHubRepos(): Promise<GitHubRepo[]> {
  if (process.env.NEXT_PHASE === "phase-production-build") return [];
  try {
    return await cache().get();
  } catch {
    return [];
  }
}

export const GITHUB_PROFILE_URL = `https://github.com/${GITHUB_USERNAME}`;

export const languageColors: Record<string, string> = {
  Python: "#3572A5",
  TypeScript: "#3178C6",
  JavaScript: "#f1e05a",
  "C++": "#f34b7d",
  C: "#555555",
  Swift: "#F05138",
  Shell: "#89e051",
  CSS: "#563d7c",
  HTML: "#e34c26",
  "Jupyter Notebook": "#DA5B0B",
};
