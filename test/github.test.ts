/**
 * The homepage's GitHub list (src/lib/github.ts): one request per fetch (no READMEs), and refreshes
 * are conditional, so an unchanged list costs a 304 (free under the rate limit).
 */
import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { loadRepos } from "../src/lib/github.ts";

type Reply = { status: number; etag?: string; body?: unknown };
const realFetch = globalThis.fetch;

function stubFetch(routes: Record<string, (ifNoneMatch: string | null) => Reply>) {
  const calls: Array<{ path: string; ifNoneMatch: string | null }> = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const ifNoneMatch = new Headers(init?.headers).get("if-none-match");
    calls.push({ path: url.pathname, ifNoneMatch });
    const route = routes[url.pathname];
    const reply = route ? route(ifNoneMatch) : { status: 404 };
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
      status: reply.status,
      headers: reply.etag ? { etag: reply.etag } : {},
    });
  }) as typeof fetch;
  return calls;
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

const repos = [
  {
    name: "agent-skills-sync",
    description: "Sync",
    html_url: "https://github.com/stark3998/agent-skills-sync",
    language: "TypeScript",
    stargazers_count: 3,
    fork: false,
    archived: false,
  },
  {
    name: "forked",
    description: null,
    html_url: "https://github.com/stark3998/forked",
    language: null,
    stargazers_count: 0,
    fork: true,
    archived: false,
  },
];

describe("GitHub repositories", () => {
  test("one request per fetch, conditional on refresh, forks left out", async () => {
    const calls = stubFetch({
      "/users/stark3998/repos": (etag) =>
        etag === 'W/"list-1"' ? { status: 304 } : { status: 200, etag: 'W/"list-1"', body: repos },
    });

    const first = await loadRepos();
    assert.deepEqual(first, [
      {
        name: "agent-skills-sync",
        description: "Sync",
        url: "https://github.com/stark3998/agent-skills-sync",
        language: "TypeScript",
        stars: 3,
      },
    ]);
    assert.deepEqual(calls, [{ path: "/users/stark3998/repos", ifNoneMatch: null }]);

    const second = await loadRepos();
    assert.deepEqual(second, first);
    assert.deepEqual(calls.slice(1), [{ path: "/users/stark3998/repos", ifNoneMatch: 'W/"list-1"' }]);
  });

  test("a failed list request is an error (the cache keeps the last good list)", async () => {
    stubFetch({ "/users/stark3998/repos": () => ({ status: 403 }) });
    await assert.rejects(loadRepos(), /403/u);
  });
});
