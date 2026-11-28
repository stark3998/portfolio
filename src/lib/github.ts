/**
 * The owner's public GitHub repositories for the homepage, fetched at runtime and cached in the
 * process for 6 hours (src/lib/refreshing-cache.ts): an expired list is served while a background
 * fetch replaces it; a failed fetch keeps the last good list (or an empty list, which hides the
 * section) and is retried after 15 minutes. Nothing is fetched while `next build` prerenders.
 *
 * A fetch is one request (the repository list; READMEs are not shown, so not fetched), and a
 * refresh is conditional (If-None-Match): a 304 does not count against GitHub's limit of 60
 * unauthenticated requests an hour per IP address. GITHUB_TOKEN (optional) raises the limit.
 */
import { processSingleton } from "./process-singleton.ts";
import { RefreshingCache } from "./refreshing-cache.ts";

const GITHUB_USERNAME = "stark3998";
const GITHUB_API = "https://api.github.com";

const TTL_MS = 6 * 60 * 60 * 1000;
const RETRY_AFTER_FAILURE_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;

export interface GitHubRepo {
  name: string;
  description: string;
  url: string;
  language: string | null;
  stars: number;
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

/** The last list GitHub sent and its ETag, for the next conditional request. */
interface Validators {
  list?: { etag?: string; value: GitHubApiRepo[] };
}

function validators(): Validators {
  return processSingleton("github-validators", () => ({}));
}

/** A GitHub API GET: never cached by Next.js (this module caches), conditional, bounded in time. */
function get(path: string, etag?: string): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    headers: { ...headers(), ...(etag ? { "If-None-Match": etag } : {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

/** One fetch of the repository list (conditional where possible); exported for tests. */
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
  return repos
    .filter((r) => !r.fork && !r.archived && r.name !== GITHUB_USERNAME)
    .map((repo) => ({
      name: repo.name,
      description: repo.description || "",
      url: repo.html_url,
      language: repo.language,
      stars: repo.stargazers_count,
    }));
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
              (fallback ? " (serving the last good list)" : ""),
          ),
      }),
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
